import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set(["https://abacus.vattams.net", ...(Deno.env.get("ABACUS_ALLOWED_ORIGINS") ?? "").split(",").map(v => v.trim()).filter(Boolean)]);
const allowed = (origin: string) => { try { const parsed=new URL(origin); return parsed.protocol==="https:" && parsed.origin===origin && allowedOrigins.has(origin); } catch { return false; } };
const cors = (origin: string) => ({ "Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin" });
const reply = (body: unknown,status:number,origin:string) => new Response(JSON.stringify(body),{status,headers:{...cors(origin),"Content-Type":"application/json","Cache-Control":"no-store"}});
const emailFor = (username:string) => username.toLowerCase()+"@accounts.abacus.invalid";
const makePassword = () => { const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%"; const bytes=new Uint8Array(24); crypto.getRandomValues(bytes); return Array.from(bytes,b=>alphabet[b%alphabet.length]).join(""); };
const tokenHex = () => { const bytes=new Uint8Array(32); crypto.getRandomValues(bytes); return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join(""); };
const normalizeGuardianName = (value:string) => value.trim().toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const usernameBase = (email:string) => (email.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]+/g,".").replace(/^[^a-z0-9]+|[^a-z0-9]+$/g,"")||"guardian").slice(0,24);

Deno.serve(async req => {
  const origin=req.headers.get("origin")??"";
  if(req.method==="OPTIONS") return allowed(origin)?new Response("ok",{headers:cors(origin)}):new Response("Origin not allowed",{status:403});
  if(req.method!=="POST") return reply({error:"Method not allowed"},405,origin||"null");
  if(!origin||!allowed(origin)) return reply({error:"Origin not allowed"},403,origin||"null");
  const url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!service) return reply({error:"Registration service is not configured"},500,origin);
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  let body:Record<string,unknown>;
  try { body=await req.json(); } catch { return reply({error:"Invalid request"},400,origin); }
  const slug=typeof body.competition_slug==="string"?body.competition_slug.trim():"";
  const email=typeof body.guardian_email==="string"?body.guardian_email.trim().toLowerCase():"";
  const phone=typeof body.guardian_whatsapp_phone==="string"?body.guardian_whatsapp_phone.replace(/\D/g,""):"";
  if(!/^[a-z0-9][a-z0-9-]{1,79}$/.test(slug)||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!/^\d{10}$/.test(phone))
    return reply({error:"Enter a valid competition, Guardian email and 10-digit WhatsApp number."},400,origin);
  const token=tokenHex();
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));
  const tokenHash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  let guardianId:string|null=null,username="",createdUserId:string|null=null,password="";
  const {data:existing,error:lookupError}=await admin.schema("abacus").from("login_accounts")
    .select("user_id,username,whatsapp_phone,is_active").eq("account_type","guardian").eq("contact_email",email).maybeSingle();
  if(lookupError) return reply({error:"Could not check the Guardian account. Please retry."},500,origin);
  if(existing){
    if(!existing.is_active) return reply({error:"Guardian account is inactive. Contact competition support."},409,origin);
    if(existing.display_name && normalizeGuardianName(existing.display_name)!==normalizeGuardianName(guardianName)) return reply({error:"This Guardian email is already linked to a different Guardian name. Contact support to verify the family details."},409,origin);
    if(existing.whatsapp_phone && existing.whatsapp_phone!=="91"+phone) return reply({error:"This Guardian email is already linked to a different WhatsApp number. Contact support to verify it."},409,origin);
    guardianId=existing.user_id; username=existing.username;
    if(!existing.whatsapp_phone){
      const {error}=await admin.schema("abacus").from("login_accounts").update({whatsapp_phone:"91"+phone}).eq("user_id",guardianId);
      if(error) return reply({error:"Could not update Guardian WhatsApp number."},500,origin);
    }
  } else {
    const {data:phoneMatches,error:phoneLookupError}=await admin.schema("abacus").from("login_accounts")
      .select("user_id,contact_email").eq("account_type","guardian").eq("whatsapp_phone","91"+phone).limit(2);
    if(phoneLookupError) return reply({error:"Could not verify the Guardian WhatsApp number. Please retry."},500,origin);
    if((phoneMatches??[]).some(account=>String(account.contact_email??"").trim().toLowerCase()!==email))
      return reply({error:"This WhatsApp number is already linked to another Guardian email. One family must use the same verified Guardian account. Contact support if this is your family."},409,origin);
    const base=usernameBase(email);
    for(let i=0;i<40;i++){
      const suffix=i===0?"":"."+(100+Math.floor(Math.random()*900))+(i>1?i:"");
      const candidate=(base.slice(0,32-suffix.length)+suffix).slice(0,32);
      const {data:found}=await admin.schema("abacus").from("login_accounts").select("user_id").eq("username",candidate).maybeSingle();
      if(!found){username=candidate;break;}
    }
    if(!username) return reply({error:"Could not allocate Guardian username."},409,origin);
    password=makePassword();
    const {data:created,error:createError}=await admin.auth.admin.createUser({
      email:emailFor(username),password,email_confirm:true,
      user_metadata:{username,display_name:"Guardian",account_type:"guardian",must_change_password:true}
    });
    if(createError||!created.user) return reply({error:"Guardian account creation failed."},422,origin);
    guardianId=created.user.id; createdUserId=created.user.id;
    const {error:mapError}=await admin.schema("abacus").from("login_accounts").insert({
      user_id:guardianId,username,display_name:"Guardian",whatsapp_phone:"91"+phone,
      account_type:"guardian",contact_email:email,created_by:null,is_active:true
    });
    if(mapError){await admin.auth.admin.deleteUser(guardianId);return reply({error:"Guardian account setup failed; partial account was removed."},500,origin);}
  }
  const {data:intent,error:intentError}=await admin.schema("abacus").rpc("abacus_create_guardian_registration_intent",{
    p_competition_slug:slug,p_guardian_email:email,p_guardian_whatsapp_phone:phone,p_token_hash:tokenHash
  });
  if(intentError||!intent?.intent_id){
    if(createdUserId){await admin.schema("abacus").from("login_accounts").delete().eq("user_id",createdUserId);await admin.auth.admin.deleteUser(createdUserId);}
    return reply({error:intentError?.message??"Could not create Guardian consent request."},400,origin);
  }
  const {error:linkError}=await admin.schema("abacus").from("registration_intents").update({guardian_user_id:guardianId}).eq("id",intent.intent_id);
  if(linkError){
    if(createdUserId){await admin.schema("abacus").from("login_accounts").delete().eq("user_id",createdUserId);await admin.auth.admin.deleteUser(createdUserId);}
    return reply({error:"Guardian account exists, but the consent request could not be linked. Contact support."},500,origin);
  }
  const consentUrl="https://abacus.vattams.net/registration?guardian_token="+token;
  const message=existing
    ? "VATTAMS International Abacus Competition\nOpen the Guardian consent form: "+consentUrl+"\nSign in to your existing Guardian account at https://abacus.vattams.net/guardian after consent to make the payment."
    : "VATTAMS International Abacus Competition\nGuardian account created.\nUsername: "+username+"\nTemporary password: "+password+"\nGuardian consent: "+consentUrl+"\nLogin: https://abacus.vattams.net/guardian\nPlease change your password after first login.";
  const whatsapp="https://wa.me/91"+phone+"?text="+encodeURIComponent(message);
  return reply({ok:true,intent_id:intent.intent_id,consent_version:intent.consent_version,status:"awaiting_guardian",
    guardian_consent_url:consentUrl,guardian_whatsapp_link:whatsapp,guardian_username:username,
    guardian_account_created:!existing,message:"Guardian consent must be completed first. No Participant account or batch has been created."},201,origin);
});