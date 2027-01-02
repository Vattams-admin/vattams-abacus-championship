import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set(["https://abacus.vattams.net", ...(Deno.env.get("ABACUS_ALLOWED_ORIGINS") ?? "").split(",").map(v => v.trim()).filter(Boolean)]);
const isAllowedOrigin = (origin: string) => {
  try {
    const parsed = new URL(origin);
    return parsed.protocol === "https:" && parsed.origin === origin && allowedOrigins.has(origin);
  } catch { return false; }
};
const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
});
const reply = (body: unknown, status: number, origin: string) => new Response(JSON.stringify(body), {
  status, headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" }
});
const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const validDob = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + "T00:00:00Z")) && new Date(v + "T00:00:00Z").toISOString().slice(0, 10) === v;

Deno.serve(async req => {
  const origin = req.headers.get("origin") ?? "";
  if (req.method === "OPTIONS") return isAllowedOrigin(origin) ? new Response("ok", { headers: cors(origin) }) : new Response("Origin not allowed", { status: 403 });
  if (req.method !== "POST" || !isAllowedOrigin(origin)) return reply({ error: "Origin or method not allowed" }, 403, "null");
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !service) return reply({ error: "Server configuration unavailable" }, 500, origin);
    const authorization = req.headers.get("Authorization") ?? "";
    const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return reply({ error: "Sign in to your Guardian account first." }, 401, origin);
    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    const user = authData.user;
    if (authError || !user?.email_confirmed_at) return reply({ error: "Your login session is invalid. Please sign in again." }, 401, origin);
    const { data: account, error: accountError } = await admin.schema("abacus").from("login_accounts")
      .select("user_id,username,display_name,account_type,contact_email,is_active")
      .eq("user_id", user.id).maybeSingle();
    if (accountError || !account || !account.is_active) return reply({ error: "Active account not found." }, 403, origin);
    if (account.account_type !== "guardian" || !account.contact_email) {
      return reply({ error: "An active Guardian account is required." }, 403, origin);
    }
    const body = await req.json().catch(() => ({}));
    if (body.action === "confirm") {
      const intentId = body.intent_id;
      const name = typeof body.student_display_name === "string" ? body.student_display_name.trim() : "";
      const dob = body.date_of_birth;
      if (!uuid(intentId) || name.length < 2 || name.length > 120 || !validDob(dob) || body.consent_accepted !== true) {
        return reply({ error: "Review the student details and accept the Guardian declaration." }, 400, origin);
      }
      const { data, error } = await admin.schema("abacus").rpc("confirm_guardian_registration", {
        p_intent_id: intentId,
        p_guardian_user_id: user.id,
        p_guardian_email: account.contact_email.trim().toLowerCase(),
        p_student_display_name: name,
        p_date_of_birth: dob
      });
      if (error) return reply({ error: error.message }, 400, origin);
      return reply({ ok: true, result: data, message: "Guardian consent recorded. Registration is now submitted for eligibility review." }, 200, origin);
    }
    if (body.action === "upload_identity_document") {
      const registrationId = body.registration_id;
      const kind = body.document_kind;
      const mime = body.mime_type;
      const encoded = body.file_base64;
      if (!uuid(registrationId) || !["guardian_government_id","child_birth_certificate","child_school_id"].includes(kind) ||
          !["application/pdf","image/jpeg","image/png"].includes(mime) || typeof encoded !== "string" || encoded.length < 20 || encoded.length > 7_000_000) {
        return reply({ error: "Choose an allowed ID document (PDF/JPG/PNG, maximum 5 MB)." }, 400, origin);
      }
      const { data: registration, error: regError } = await admin.schema("abacus").from("registrations")
        .select("id,guardian_user_id,registration_status").eq("id", registrationId).eq("guardian_user_id", user.id).maybeSingle();
      if (regError || !registration) return reply({ error: "This registration does not belong to your Guardian account." }, 404, origin);
      if (registration.registration_status !== "submitted") return reply({ error: "Documents can be submitted only after Guardian consent and before Admin review." }, 409, origin);
      let bytes: Uint8Array;
      try { const binary = atob(encoded); bytes = Uint8Array.from(binary, c => c.charCodeAt(0)); }
      catch { return reply({ error: "Invalid document data." }, 400, origin); }
      if (bytes.byteLength < 16 || bytes.byteLength > 5 * 1024 * 1024) return reply({ error: "Document must be no larger than 5 MB." }, 400, origin);
      const signature = Array.from(bytes.slice(0, 8));
      const valid = mime === "application/pdf" ? new TextDecoder().decode(bytes.slice(0,5)) === "%PDF-" :
        mime === "image/jpeg" ? signature[0] === 255 && signature[1] === 216 && signature[2] === 255 :
        signature.join(",") === "137,80,78,71,13,10,26,10";
      if (!valid) return reply({ error: "The file content does not match its selected type." }, 400, origin);
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,"0")).join("");
      const { data: matches, error: matchError } = await admin.schema("abacus").from("registration_identity_documents")
        .select("registration_id,guardian_user_id,document_kind").eq("document_sha256", hash).limit(10);
      if (matchError) return reply({ error: "Could not run duplicate-document checks." }, 500, origin);
      const reused = (matches ?? []).some(row => row.registration_id !== registrationId &&
        !(kind === "guardian_government_id" && row.guardian_user_id === user.id && row.document_kind === "guardian_government_id"));
      if (reused) return reply({ error: "This document is already linked to another family or child. Please upload the correct original document or contact support for manual verification." }, 409, origin);
      const ext = mime === "application/pdf" ? "pdf" : mime === "image/jpeg" ? "jpg" : "png";
      const path = user.id + "/" + registrationId + "/" + crypto.randomUUID() + "." + ext;
      const { data: prior } = await admin.schema("abacus").from("registration_identity_documents")
        .select("object_path").eq("registration_id", registrationId).maybeSingle();
      const { error: uploadError } = await admin.storage.from("abacus-guardian-verification").upload(path, bytes, { contentType: mime, upsert: false });
      if (uploadError) return reply({ error: "Secure document upload failed." }, 500, origin);
      const { error: saveError } = await admin.schema("abacus").from("registration_identity_documents").upsert({
        registration_id: registrationId, guardian_user_id: user.id, document_kind: kind,
        object_path: path, mime_type: mime, file_size_bytes: bytes.byteLength, document_sha256: hash,
        status: "pending", reviewed_by: null, reviewed_at: null, review_note: null, submitted_at: new Date().toISOString()
      }, { onConflict: "registration_id" });
      if (saveError) { await admin.storage.from("abacus-guardian-verification").remove([path]); return reply({ error: "Could not save the verification request." }, 500, origin); }
      if (prior?.object_path) await admin.storage.from("abacus-guardian-verification").remove([prior.object_path]);
      return reply({ ok: true, status: "pending", message: "Document uploaded securely. Admin verification is pending." }, 200, origin);
    }
    if (body.action !== "dashboard") return reply({ error: "Unsupported action." }, 400, origin);
    const { data: requests, error: requestsError } = await admin.schema("abacus").from("registration_intents")
      .select("id,student_user_id,student_display_name,preferred_batch_no,expires_at,created_at,status")
      .eq("guardian_email", account.contact_email.trim().toLowerCase())
      .eq("guardian_user_id", user.id)
      .eq("status", "awaiting_guardian")
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false }).limit(50);
    if (requestsError) return reply({ error: "Unable to load Guardian consent requests." }, 500, origin);
    const studentIds = [...new Set((requests ?? []).map(r => r.student_user_id).filter(Boolean))];
    let students: Array<{ user_id: string; username: string; display_name: string | null }> = [];
    if (studentIds.length) {
      const { data } = await admin.schema("abacus").from("login_accounts").select("user_id,username,display_name").in("user_id", studentIds);
      students = data ?? [];
    }
    const studentMap = new Map(students.map(s => [s.user_id, s]));
    const result = (requests ?? []).map(r => ({
      id: r.id,
      student_name: r.student_display_name || studentMap.get(r.student_user_id)?.display_name || studentMap.get(r.student_user_id)?.username || "Student",
      preferred_batch_no: r.preferred_batch_no,
      expires_at: r.expires_at,
      created_at: r.created_at
    }));
    const r2CompetitionId = "0e9bd1aa-9380-41e7-81fb-94b094448a72";
    const { data: registrations, error: registrationsError } = await admin.schema("abacus").from("registrations")
      .select("id,competition_id,student_display_name,batch_no,eligibility_status,registration_status")
      .eq("guardian_user_id", user.id).eq("competition_id", r2CompetitionId)
      .order("created_at", { ascending: false }).limit(50);
    if (registrationsError) return reply({ error: "Unable to load Guardian payment registrations." }, 500, origin);
    const { data: competition, error: competitionError } = await admin.schema("abacus").from("competitions")
      .select("prebooking_fee_inr,competition_fee_inr,prebooking_payment_opens_at")
      .eq("id", r2CompetitionId).maybeSingle();
    if (competitionError || !competition) return reply({ error: "Competition payment settings are unavailable." }, 503, origin);
    const registrationIds = (registrations ?? []).map(r => r.id);
    let payments: Array<{ id: string; registration_id: string; payment_stage: string; amount_inr: number; status: string; provider_reference: string | null; submitted_at: string | null; admin_note: string | null }> = [];
    if (registrationIds.length) {
      const { data: paymentRows, error: paymentsError } = await admin.schema("abacus").from("registration_payments")
        .select("id,registration_id,payment_stage,amount_inr,status,provider_reference,submitted_at,admin_note")
        .in("registration_id", registrationIds).order("created_at", { ascending: false });
      if (paymentsError) return reply({ error: "Unable to load Guardian payment status." }, 500, origin);
      payments = paymentRows ?? [];
    }
    const { data: hallTickets, error: hallTicketError } = registrationIds.length
      ? await admin.schema("abacus").from("hall_tickets").select("registration_id,ticket_number,issued_at,revoked_at").in("registration_id", registrationIds)
      : { data: [], error: null };
    if (hallTicketError) return reply({ error: "Unable to load Guardian hall ticket details." }, 500, origin);
    const hallTicketMap = new Map((hallTickets ?? []).map(ticket => [ticket.registration_id, ticket]));
    const { data: identityDocs, error: identityError } = registrationIds.length
      ? await admin.schema("abacus").from("registration_identity_documents").select("registration_id,document_kind,status,submitted_at,review_note").in("registration_id", registrationIds)
      : { data: [], error: null };
    if (identityError) return reply({ error: "Unable to load identity verification status." }, 500, origin);
    const identityMap = new Map((identityDocs ?? []).map(doc => [doc.registration_id, doc]));
    const guardianRegistrations = (registrations ?? []).map(r => ({
      ...r,
      prebooking_fee_inr: competition.prebooking_fee_inr,
      competition_fee_inr: competition.competition_fee_inr,
      prebooking_payment_opens_at: competition.prebooking_payment_opens_at,
      payments: payments.filter(p => p.registration_id === r.id),
      hall_ticket: hallTicketMap.get(r.id) ?? null
    }));
    return reply({ ok: true, account_type: "guardian", guardian_name: account.display_name ?? account.username, guardian_requests: result, guardian_registrations: guardianRegistrations }, 200, origin);
  } catch (e) {
    return reply({ error: e instanceof Error ? e.message : "Guardian request could not be processed." }, 500, origin);
  }
});