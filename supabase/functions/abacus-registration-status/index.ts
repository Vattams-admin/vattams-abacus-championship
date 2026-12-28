import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = (Deno.env.get("ABACUS_ALLOWED_ORIGINS") ?? "https://vattams-abacus-championship.pages.dev").split(",").map(v => v.trim()).filter(Boolean);
const isAllowedOrigin = (origin: string) => allowedOrigins.includes(origin) || origin === "https://abacus.vattams.net";
const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
});
const reply = (body: unknown, status: number, origin: string) => new Response(JSON.stringify(body), {
  status, headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" }
});

Deno.serve(async req => {
  const origin = req.headers.get("origin") ?? "";
  if (req.method === "OPTIONS") return isAllowedOrigin(origin)
    ? new Response("ok", { headers: cors(origin) })
    : new Response("Origin not allowed", { status: 403 });
  if (req.method !== "POST" || !isAllowedOrigin(origin)) return reply({ error: "Origin or method not allowed" }, 403, origin || "null");

  const url = Deno.env.get("SUPABASE_URL");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !service) return reply({ error: "Registration status service unavailable" }, 503, origin);
  const token = (req.headers.get("Authorization") ?? "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return reply({ error: "Sign in required" }, 401, origin);
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  const user = auth.user;
  if (authError || !user?.email_confirmed_at) return reply({ error: "Verified sign-in required" }, 401, origin);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ error: "Invalid request" }, 400, origin); }
  const registrationId = typeof body.registration_id === "string" ? body.registration_id : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(registrationId)) {
    return reply({ error: "Valid registration reference required" }, 400, origin);
  }

  const { data: registration, error: registrationError } = await admin.schema("abacus").from("registrations")
    .select("id,competition_id,student_user_id,guardian_user_id,student_display_name,date_of_birth,batch_no,eligibility_status,registration_status,created_at")
    .eq("id", registrationId).maybeSingle();
  if (registrationError || !registration) return reply({ error: "Registration not found" }, 404, origin);
  if (user.id !== registration.student_user_id && user.id !== registration.guardian_user_id) {
    return reply({ error: "You are not linked to this registration" }, 403, origin);
  }

  const [competitionResult, paymentsResult] = await Promise.all([
    admin.schema("abacus").from("competitions")
      .select("title,starts_at,prebooking_fee_inr,competition_fee_inr")
      .eq("id", registration.competition_id).maybeSingle(),
    admin.schema("abacus").from("registration_payments")
      .select("payment_stage,amount_inr,status,submitted_at,verified_at")
      .eq("registration_id", registrationId).order("submitted_at", { ascending: true })
  ]);
  if (competitionResult.error || !competitionResult.data || paymentsResult.error) {
    return reply({ error: "Unable to load registration status. Please retry." }, 503, origin);
  }
  return reply({
    ok: true,
    result: {
      registration: {
        id: registration.id,
        student_display_name: registration.student_display_name,
        date_of_birth: registration.date_of_birth,
        batch_no: registration.batch_no,
        eligibility_status: registration.eligibility_status,
        registration_status: registration.registration_status,
        created_at: registration.created_at
      },
      competition: competitionResult.data,
      payments: paymentsResult.data ?? []
    }
  }, 200, origin);
});
