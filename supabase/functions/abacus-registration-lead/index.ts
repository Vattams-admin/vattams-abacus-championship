import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://abacus.vattams.net",
  "https://vattams-abacus-championship.pages.dev",
  ...(Deno.env.get("ABACUS_ALLOWED_ORIGINS") ?? "").split(",").map(v => v.trim()).filter(Boolean),
]);
const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const reply = (body: unknown, status: number, origin: string) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") ?? "";
  if (req.method === "OPTIONS") return allowedOrigins.has(origin)
    ? new Response("ok", { headers: cors(origin) })
    : new Response("Origin not allowed", { status: 403 });
  if (req.method !== "POST" || !allowedOrigins.has(origin)) return reply({ error: "Origin or method not allowed" }, 403, origin || "null");

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return reply({ error: "Registration service configuration is incomplete" }, 500, origin);
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await req.json();

    // Quiet honeypot: bots receive a generic success without creating a record.
    if (typeof body.website === "string" && body.website.trim()) return reply({ ok: true }, 200, origin);

    const name = typeof body.full_name === "string" ? body.full_name.trim().replace(/\s+/g, " ") : "";
    const mobile = typeof body.mobile_number === "string" ? body.mobile_number.replace(/\D/g, "") : "";
    const age = Number(body.age_years);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const consent = body.contact_consent === true;
    if (name.length < 2 || name.length > 120) return reply({ error: "Enter a valid full name." }, 400, origin);
    if (!/^[6-9][0-9]{9}$/.test(mobile)) return reply({ error: "Enter a valid 10-digit Indian mobile number." }, 400, origin);
    if (!Number.isInteger(age) || age < 3 || age > 99) return reply({ error: "Enter age between 3 and 99." }, 400, origin);
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({ error: "Enter a valid email address." }, 400, origin);
    if (!consent) return reply({ error: "Please allow the competition team to contact you about registration support." }, 400, origin);

    const { data: competition, error: competitionError } = await admin.schema("abacus").from("competitions")
      .select("id,registration_opens_at,registration_closes_at,status").eq("slug", "vattams-abacus-championship-r2").maybeSingle();
    if (competitionError || !competition) return reply({ error: "Competition details are temporarily unavailable." }, 503, origin);
    const now = Date.now();
    if (competition.status !== "registration_open" ||
        (competition.registration_opens_at && now < Date.parse(competition.registration_opens_at)) ||
        (competition.registration_closes_at && now > Date.parse(competition.registration_closes_at))) {
      return reply({ error: "Registration enquiry is not open at this time." }, 403, origin);
    }

    const since = new Date(now - 24 * 60 * 60 * 1000).toISOString();
    const leads = admin.schema("abacus").from("registration_support_leads");
    const [mobileCount, emailCount] = await Promise.all([
      leads.select("id", { count: "exact", head: true }).gte("created_at", since).eq("mobile_number", mobile),
      leads.select("id", { count: "exact", head: true }).gte("created_at", since).eq("email", email),
    ]);
    if (mobileCount.error || emailCount.error) return reply({ error: "Unable to validate your request. Please try again." }, 503, origin);
    if ((mobileCount.count ?? 0) >= 3 || (emailCount.count ?? 0) >= 3) return reply({ error: "A few requests were already received for these contact details. Please contact competition support directly." }, 429, origin);

    const { data, error } = await admin.schema("abacus").from("registration_support_leads").insert({
      competition_id: competition.id, full_name: name, mobile_number: mobile,
      age_years: age, email, contact_consent: true,
    }).select("id,created_at").single();
    if (error || !data) return reply({ error: "Could not save your details. Please retry." }, 500, origin);
    return reply({ ok: true, lead_id: data.id, message: "Your details are saved. Continue to participant / guardian sign in." }, 201, origin);
  } catch {
    return reply({ error: "The registration details could not be saved. Please try again." }, 500, origin);
  }
});