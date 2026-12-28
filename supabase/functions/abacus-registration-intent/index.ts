import { createClient } from "npm:@supabase/supabase-js@2";
const allowedOrigins = new Set(["https://abacus.vattams.net", ...(Deno.env.get("ABACUS_ALLOWED_ORIGINS") ?? "").split(",").map(v => v.trim()).filter(Boolean)]);
const isAllowedOrigin = (origin: string) => {
  try {
    const parsed = new URL(origin);
    return parsed.protocol === "https:" && parsed.origin === origin && allowedOrigins.has(origin);
  } catch { return false; }
};
function corsHeaders(origin: string) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
function reply(body: unknown, status = 200, origin = "null") {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
const emailFor = (username: string) => username.toLowerCase() + "@accounts.abacus.invalid";
const makeTemporaryPassword = () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const bytes = new Uint8Array(24); crypto.getRandomValues(bytes);
  return Array.from(bytes, b => alphabet[b % alphabet.length]).join("");
};
const usernameBase = (email: string) => {
  const local = email.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]+/g, ".").replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
  return (local || "guardian").slice(0, 24);
};
const whatsappExistingAccountLink = (phone: string, username: string) => {
  const message = "VATTAMS International Abacus Competition\n" +
    "Your existing Guardian account is linked to this registration.\n" +
    "Username: " + username + "\n" +
    "Please use your existing password to sign in: https://abacus.vattams.net/account";
  return "https://wa.me/" + phone + "?text=" + encodeURIComponent(message);
};
const whatsappCredentialLink = (phone: string, username: string, password: string) => {
  const message = "VATTAMS International Abacus Competition\n" +
    "Your Guardian account is ready.\n" +
    "Username: " + username + "\n" +
    "Temporary password: " + password + "\n" +
    "Login: https://abacus.vattams.net/account\n" +
    "Please sign in and change your password after first login.";
  return "https://wa.me/" + phone + "?text=" + encodeURIComponent(message);
};

function getAdmin() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("Server configuration is incomplete");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function verifiedUser(req: Request, admin: ReturnType<typeof getAdmin>) {
  const match = (req.headers.get("Authorization") ?? "").match(/^Bearer\s+(.+)$/i);
  if (!match) throw new Error("Authentication required");
  const { data, error } = await admin.auth.getUser(match[1]);
  if (error || !data.user?.email || !data.user.email_confirmed_at) throw new Error("A verified email sign-in is required");
  return data.user;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") ?? "";
  if (req.method === "OPTIONS") return isAllowedOrigin(origin)
    ? new Response("ok", { headers: corsHeaders(origin) })
    : new Response("Origin not allowed", { status: 403 });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  if (!origin || !isAllowedOrigin(origin)) return reply({ error: "Origin not allowed" }, 403);
  try {
    const admin = getAdmin();
    const user = await verifiedUser(req, admin);
    const { data: participantAccount, error: participantAccountError } = await admin.schema("abacus").from("login_accounts")
      .select("account_type,is_active").eq("user_id", user.id).maybeSingle();
    if (participantAccountError || !participantAccount?.is_active || participantAccount.account_type !== "participant") {
      return reply({ error: "Only an active participant account can start a registration." }, 403, origin);
    }
    const body = await req.json();
    const competitionSlug = typeof body.competition_slug === "string" ? body.competition_slug.trim() : "";
    const guardianEmail = typeof body.guardian_email === "string" ? body.guardian_email.trim().toLowerCase() : "";
    const guardianWhatsappPhone = typeof body.guardian_whatsapp_phone === "string" ? body.guardian_whatsapp_phone.replace(/\D/g, "") : "";
    const preferredBatchNo = Number(body.preferred_batch_no);
    if (!Number.isInteger(preferredBatchNo) || preferredBatchNo < 1 || preferredBatchNo > 6) return reply({ error: "Choose one of the six available competition batches" }, 400, origin);
    if (!/^[a-z0-9][a-z0-9-]{1,79}$/.test(competitionSlug)) return reply({ error: "Invalid competition" }, 400, origin);
    if (guardianEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guardianEmail)) return reply({ error: "Enter a valid guardian email address" }, 400, origin);
    if (!/^\\d{10}$/.test(guardianWhatsappPhone)) return reply({ error: "Enter a valid 10-digit Indian Guardian WhatsApp number." }, 400, origin);
    if (guardianEmail === user.email.toLowerCase()) return reply({ error: "A separate guardian account is required for this consent workflow" }, 400, origin);
    const { data, error } = await admin.rpc("abacus_create_registration_intent", {
      p_competition_slug: competitionSlug,
      p_student_user_id: user.id,
      p_guardian_email: guardianEmail,
      p_preferred_batch_no: preferredBatchNo,
    });
    if (error) return reply({ error: error.message }, error.code === "23505" ? 409 : 400, origin);
    const { error: phoneError } = await admin.schema("abacus").from("registration_intents")
      .update({ guardian_whatsapp_phone: guardianWhatsappPhone }).eq("id", data.intent_id);
    if (phoneError) return reply({ error: "Registration request was created, but guardian WhatsApp number could not be saved. Please retry." }, 500, origin);

    let guardianUserId: string | null = null;
    let guardianUsername = "";
    let whatsappLink: string | null = null;
    const { data: existingGuardian, error: guardianLookupError } = await admin.schema("abacus").from("login_accounts")
      .select("user_id,username,whatsapp_phone,is_active").eq("account_type", "guardian").eq("contact_email", guardianEmail).maybeSingle();
    if (guardianLookupError) return reply({ error: "Could not check the existing Guardian account. Please retry." }, 500, origin);
    if (existingGuardian) {
      if (!existingGuardian.is_active) return reply({ error: "A Guardian account exists for this email but is inactive. Contact competition support." }, 409, origin);
      guardianUserId = existingGuardian.user_id;
      guardianUsername = existingGuardian.username;
      whatsappLink = whatsappExistingAccountLink("91" + guardianWhatsappPhone, guardianUsername);
      if (existingGuardian.whatsapp_phone && existingGuardian.whatsapp_phone !== "91" + guardianWhatsappPhone) {
        return reply({ error: "This Guardian email is already linked to a different WhatsApp number. Contact competition support to verify the number." }, 409, origin);
      }
      if (!existingGuardian.whatsapp_phone) {
        const { error: phoneUpdateError } = await admin.schema("abacus").from("login_accounts")
          .update({ whatsapp_phone: "91" + guardianWhatsappPhone }).eq("user_id", guardianUserId);
        if (phoneUpdateError) return reply({ error: "Could not update the Guardian contact number." }, 500, origin);
      }
    } else {
      const base = usernameBase(guardianEmail);
      let username = "";
      for (let attempt = 0; attempt < 40; attempt++) {
        const suffix = attempt === 0 ? "" : "." + (100 + Math.floor(Math.random() * 900)) + (attempt > 1 ? attempt : "");
        const candidate = (base.slice(0, 32 - suffix.length) + suffix).slice(0, 32);
        const { data: found } = await admin.schema("abacus").from("login_accounts").select("user_id").eq("username", candidate).maybeSingle();
        if (!found) { username = candidate; break; }
      }
      if (!username) return reply({ error: "Could not allocate a Guardian username. Please retry." }, 409, origin);
      const temporaryPassword = makeTemporaryPassword();
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email: emailFor(username), password: temporaryPassword, email_confirm: true,
        user_metadata: { username, display_name: "Guardian", account_type: "guardian" }
      });
      if (createError || !created.user) return reply({ error: "Guardian account creation failed: " + (createError?.message ?? "unknown error") }, 422, origin);
      const { error: mapError } = await admin.schema("abacus").from("login_accounts").insert({
        user_id: created.user.id, username, display_name: "Guardian", whatsapp_phone: "91" + guardianWhatsappPhone,
        account_type: "guardian", contact_email: guardianEmail, created_by: user.id, is_active: true
      });
      if (mapError) {
        await admin.auth.admin.deleteUser(created.user.id);
        return reply({ error: "Guardian account setup failed; partial account was removed." }, 500, origin);
      }
      guardianUserId = created.user.id;
      guardianUsername = username;
      whatsappLink = whatsappCredentialLink("91" + guardianWhatsappPhone, username, temporaryPassword);
    }
    const { error: linkError } = await admin.schema("abacus").from("registration_intents")
      .update({ guardian_user_id: guardianUserId }).eq("id", data.intent_id);
    if (linkError) return reply({ error: "Guardian account exists, but the consent request could not be linked. Contact support before continuing." }, 500, origin);
    return reply({ ...data, guardian_account_created: !existingGuardian, guardian_username: guardianUsername, guardian_whatsapp_link: whatsappLink, message: "No participant name or date of birth has been collected yet. Share this reference with the named guardian; the guardian will enter the participant details after reviewing the consent statement." }, 201, origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request could not be processed";
    return reply({ error: message }, message === "Authentication required" || message.includes("verified email") ? 401 : 400, origin);
  }
});
