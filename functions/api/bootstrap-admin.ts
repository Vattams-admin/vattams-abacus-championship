const SUPABASE_FUNCTION = "https://barghfaltgyopknnxmsv.supabase.co/functions/v1/abacus-admin-workflow";
const PUBLISHABLE_KEY = "sb_publishable_XJ-psGSE_6M9LYCxmeMg0g_hIKp_0Jk";

export const onRequestPost = async ({ request }: { request: Request }) => {
  const origin = new URL(request.url).origin;
  const hostname = new URL(origin).hostname;
  const trusted = hostname === "abacus.vattams.net" ||
    hostname === "vattams-abacus-championship.pages.dev" ||
    hostname.endsWith(".vattams-abacus-championship.pages.dev");
  if (!trusted) return Response.json({ error: "Untrusted site origin." }, { status: 403 });
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return Response.json({ error: "JSON request required." }, { status: 415 });
  }
  const raw = await request.text();
  if (raw.length > 12000) return Response.json({ error: "Request too large." }, { status: 413 });
  let payload: unknown;
  try { payload = JSON.parse(raw); } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const upstream = await fetch(SUPABASE_FUNCTION, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": PUBLISHABLE_KEY,
      "Authorization": `Bearer ${PUBLISHABLE_KEY}`,
      "Origin": origin
    },
    body: JSON.stringify(payload)
  });
  const body = await upstream.text();
  return new Response(body, {
    status: upstream.status,
    headers: { "Content-Type": upstream.headers.get("content-type") ?? "application/json", "Cache-Control": "no-store" }
  });
};
