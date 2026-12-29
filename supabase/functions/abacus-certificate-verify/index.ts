import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowedOrigins = new Set(["https://abacus.vattams.net"]);
const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Cache-Control": "no-store",
  "Vary": "Origin"
});
const json = (body: unknown, status: number, origin: string) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  if (req.method === "OPTIONS") {
    if (!allowedOrigins.has(origin)) return new Response("Origin not allowed", { status: 403 });
    return new Response("ok", { headers: cors(origin) });
  }
  if (req.method !== "GET" || (origin && !allowedOrigins.has(origin))) {
    return json({ error: "Request not allowed" }, 403, origin || "https://abacus.vattams.net");
  }
  const url = Deno.env.get("SUPABASE_URL");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !service) return json({ error: "Verification service unavailable" }, 503, origin || "https://abacus.vattams.net");
  const certificateId = new URL(req.url).searchParams.get("id")?.trim() ?? "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(certificateId)) {
    return json({ valid: false, error: "Invalid certificate reference" }, 400, origin || "https://abacus.vattams.net");
  }
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: certificate, error } = await admin.schema("abacus").from("certificates")
    .select("id,certificate_number,issued_at,revoked_at,publication_id")
    .eq("id", certificateId).maybeSingle();
  if (error) return json({ error: "Verification lookup failed" }, 503, origin || "https://abacus.vattams.net");
  if (!certificate) return json({ valid: false, error: "Certificate not found" }, 404, origin || "https://abacus.vattams.net");

  const { data: publication, error: publicationError } = await admin.schema("abacus").from("result_publications")
    .select("id,registration_id,competition_id,rank_position,result_status,published_at")
    .eq("id", certificate.publication_id).maybeSingle();
  if (publicationError || !publication) return json({ error: "Certificate record is incomplete" }, 503, origin || "https://abacus.vattams.net");
  const [{ data: registration }, { data: competition }, { data: ageGroup }] = await Promise.all([
    admin.schema("abacus").from("registrations").select("student_display_name,age_group_id").eq("id", publication.registration_id).maybeSingle(),
    admin.schema("abacus").from("competitions").select("title").eq("id", publication.competition_id).maybeSingle(),
    admin.schema("abacus").from("age_groups").select("label").eq("id", (await admin.schema("abacus").from("registrations").select("age_group_id").eq("id", publication.registration_id).maybeSingle()).data?.age_group_id ?? "").maybeSingle()
  ]);
  if (!registration || !competition) return json({ error: "Certificate details are unavailable" }, 503, origin || "https://abacus.vattams.net");
  const revoked = Boolean(certificate.revoked_at);
  const published = Boolean(publication.published_at) && ["approved", "corrected"].includes(publication.result_status);
  return json({
    valid: !revoked && published,
    status: revoked ? "revoked" : published ? "valid" : "not_published",
    certificate_number: certificate.certificate_number,
    participant_name: registration.student_display_name,
    competition: competition.title,
    age_group: ageGroup?.label ?? null,
    rank: publication.rank_position,
    issued_at: certificate.issued_at
  }, 200, origin || "https://abacus.vattams.net");
});
