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
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
});
const reply = (body: unknown, status: number, origin: string) => new Response(JSON.stringify(body), {
  status, headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" }
});

Deno.serve(async req => {
  const origin = req.headers.get("origin") ?? "";
  if (req.method === "OPTIONS") return isAllowedOrigin(origin)
    ? new Response("ok", { headers: cors(origin) }) : new Response("Origin not allowed", { status: 403 });
  if (req.method !== "POST" || !isAllowedOrigin(origin)) return reply({ error: "Origin or method not allowed" }, 403, "null");

  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return reply({ error: "Payment service configuration unavailable" }, 500, origin);

  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return reply({ error: "Sign in required" }, 401, origin);
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  const user = auth.user;
  if (authError || !user?.email_confirmed_at) return reply({ error: "Verified sign-in required" }, 401, origin);

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (contentLength > 8192) return reply({ error: "Request is too large." }, 413, origin);
  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > 8192) return reply({ error: "Request is too large." }, 413, origin);
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) return reply({ error: "Invalid request" }, 400, origin);
  } catch { return reply({ error: "Invalid request" }, 400, origin); }
  const registrationId = typeof body.registration_id === "string" ? body.registration_id : "";
  const stage = body.payment_stage;
  const reference = typeof body.provider_reference === "string" ? body.provider_reference.trim() : "";
  if (stage !== "prebooking" && stage !== "balance") return reply({ error: "Invalid payment stage." }, 400, origin);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(registrationId) ||
      reference.length < 6 || reference.length > 80 || !/^[A-Za-z0-9-]+$/.test(reference)) {
    return reply({ error: "Enter a valid registration and UPI transaction reference (6–80 letters or digits)." }, 400, origin);
  }

  const { data: payerAccount, error: payerAccountError } = await admin.schema("abacus").from("login_accounts")
    .select("account_type,is_active").eq("user_id", user.id).maybeSingle();
  if (payerAccountError || !payerAccount?.is_active || payerAccount.account_type !== "guardian") {
    return reply({ error: "Only the linked Guardian account can make competition payments. Student payment is disabled." }, 403, origin);
  }

  const { data: registration, error: registrationError } = await admin.schema("abacus").from("registrations")
    .select("id,competition_id,student_user_id,guardian_user_id,eligibility_status,registration_status")
    .eq("id", registrationId).maybeSingle();
  if (registrationError || !registration || registration.guardian_user_id !== user.id) return reply({ error: "Registration not found or not linked to this Guardian account." }, 404, origin);
  if (registration.competition_id !== "0e9bd1aa-9380-41e7-81fb-94b094448a72") return reply({ error: "This is not an R2 registration." }, 409, origin);
  const { data: competition, error: competitionError } = await admin.schema("abacus").from("competitions")
    .select("prebooking_payment_opens_at,prebooking_fee_inr,competition_fee_inr")
    .eq("id", registration.competition_id).maybeSingle();
  if (competitionError || !competition) return reply({ error: "Competition payment configuration is unavailable. Contact support." }, 503, origin);
  const prebookingAmount = Number(competition.prebooking_fee_inr);
  const totalAmount = Number(competition.competition_fee_inr);
  const amount = stage === "prebooking" ? prebookingAmount : totalAmount - prebookingAmount;
  if (!Number.isInteger(prebookingAmount) || !Number.isInteger(totalAmount) || amount <= 0) {
    return reply({ error: "Competition payment amounts are not configured correctly." }, 503, origin);
  }
  if (stage === "prebooking" && (!competition.prebooking_payment_opens_at || Date.now() < Date.parse(competition.prebooking_payment_opens_at))) {
    return reply({ error: "₹399 pre-booking payment opens on 29 December 2026 at 12:00 AM IST. Complete the remaining registration steps now." }, 423, origin);
  }
  if (stage === "balance") {
    if (registration.eligibility_status !== "approved" || registration.registration_status !== "confirmed") {
      return reply({ error: "The ₹799 balance payment becomes available after registration eligibility is approved." }, 423, origin);
    }
    const { data: prebooking, error: prebookingError } = await admin.schema("abacus").from("registration_payments")
      .select("id,status").eq("registration_id", registrationId).eq("payment_stage", "prebooking").maybeSingle();
    if (prebookingError) return reply({ error: "Unable to verify the pre-booking payment status." }, 503, origin);
    if (!prebooking || prebooking.status !== "verified") {
      return reply({ error: "The ₹399 pre-booking payment must be verified before paying the balance." }, 423, origin);
    }
  }
  const { data: existing, error: existingError } = await admin.schema("abacus").from("registration_payments")
    .select("id,status").eq("registration_id", registrationId).eq("payment_stage", stage).maybeSingle();
  if (existingError) return reply({ error: "Could not check existing payment status." }, 500, origin);
  if (existing && existing.status !== "rejected") return reply({ error: "A payment record already exists for this stage. Contact competition support if it needs correction." }, 409, origin);

  const row = {
    competition_id: registration.competition_id, registration_id: registrationId, payer_user_id: user.id,
    payment_stage: stage, amount_inr: amount, payment_method: "upi_manual",
    provider_reference: reference, status: "pending", submitted_at: new Date().toISOString(),
    verified_by: null, verified_at: null, admin_note: null
  };
  const write = existing
    ? await admin.schema("abacus").from("registration_payments").update(row).eq("id", existing.id).select("id,status,payment_stage,amount_inr").single()
    : await admin.schema("abacus").from("registration_payments").insert(row).select("id,status,payment_stage,amount_inr").single();
  if (write.error || !write.data) return reply({ error: "Could not save payment submission." }, 422, origin);

  await admin.schema("abacus").from("audit_events").insert({
    actor_user_id: user.id, actor_kind: "guardian", action: "registration_payment_submitted",
    entity_type: "registration", entity_id: registrationId,
    metadata: { payment_id: write.data.id, payment_stage: stage, amount_inr: amount, method: "upi_manual" }
  });
  return reply({ ok: true, result: write.data, message: "UPI payment reference submitted. Payment remains pending until the competition admin verifies it." }, 201, origin);
});