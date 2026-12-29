import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowedOrigins = (Deno.env.get("ABACUS_ALLOWED_ORIGINS") ?? "https://vattams-abacus-championship.pages.dev").split(",").map((v) => v.trim()).filter(Boolean);
const headers = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
function reply(body: unknown, status: number, origin: string) {
  return new Response(JSON.stringify(body), { status, headers: { ...headers(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") ?? "";
  if (req.method === "OPTIONS") return allowedOrigins.includes(origin) ? new Response("ok", { headers: headers(origin) }) : new Response("Origin not allowed", { status: 403 });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405, "null");
  if (!origin || !allowedOrigins.includes(origin)) return reply({ error: "Origin not allowed" }, 403, "null");
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return reply({ error: "Authentication required" }, 401, origin);
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return reply({ error: "Server configuration unavailable" }, 500, origin);
  const userClient = createClient(url, anon, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
  const adminClient = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await userClient.auth.getUser();
  if (error || !data.user || !data.user.email_confirmed_at) return reply({ error: "A verified signed-in participant account is required" }, 401, origin);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ error: "Invalid JSON body" }, 400, origin); }
  const userId = data.user.id, action = body.action;
  let rpcName: string, rpcArgs: Record<string, unknown>;
  if (action === "list_my_competitions") {
    rpcName = "participant_list_my_competitions";
    rpcArgs = { p_user_id: userId };
  } else if (action === "get_guardian_practice_progress") {
    rpcName = "guardian_practice_progress"; rpcArgs = { p_guardian_user_id: userId };
  } else if (action === "get_guardian_practice_weak_areas") {
    rpcName = "guardian_practice_weak_areas"; rpcArgs = { p_guardian_user_id: userId };
  } else if (action === "get_practice_history") {
    const page = Number.isSafeInteger(body.page) && Number(body.page) >= 1 ? Number(body.page) : 1;
    const pageSize = Number.isSafeInteger(body.page_size) && Number(body.page_size) >= 1 ? Math.min(Number(body.page_size), 500) : 500;
    rpcName = "participant_practice_history_page"; rpcArgs = { p_user_id: userId, p_page: page, p_page_size: pageSize };
  } else if (action === "get_guardian_practice_history") {
    if (typeof body.registration_id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.registration_id)) return reply({ error: "Valid registration ID is required" }, 400, origin);
    const page = Number.isSafeInteger(body.page) && Number(body.page) >= 1 ? Number(body.page) : 1;
    const pageSize = Number.isSafeInteger(body.page_size) && Number(body.page_size) >= 1 ? Math.min(Number(body.page_size), 500) : 500;
    rpcName = "guardian_practice_history_page"; rpcArgs = { p_guardian_user_id: userId, p_registration_id: body.registration_id, p_page: page, p_page_size: pageSize };
  } else if (action === "get_practice_progress") {
    rpcName = "participant_practice_progress"; rpcArgs = { p_user_id: userId };
  } else if (action === "get_practice_weak_areas") {
    rpcName = "participant_practice_weak_areas"; rpcArgs = { p_user_id: userId };
  } else if (action === "start_or_resume") {
    if (typeof body.competition_id !== "string") return reply({ error: "Competition ID is required" }, 400, origin);
    rpcName = "exam_start_or_resume"; rpcArgs = { p_user_id: userId, p_competition_id: body.competition_id };
  } else if (action === "save_response") {
    if (typeof body.attempt_id !== "string" || typeof body.question_id !== "string" || typeof body.response_version !== "number" || !Number.isSafeInteger(body.response_version) || body.response_version < 1 || typeof body.response !== "string") return reply({ error: "Invalid response payload" }, 400, origin);
    if (JSON.stringify(body.response).length > 12000) return reply({ error: "Response is too large" }, 413, origin);
    rpcName = "exam_save_response";
    rpcArgs = { p_user_id: userId, p_attempt_id: body.attempt_id, p_question_id: body.question_id, p_response: body.response, p_response_version: body.response_version, p_client_saved_at: typeof body.client_saved_at === "string" ? body.client_saved_at : null };
  } else if (action === "submit") {
    if (typeof body.attempt_id !== "string") return reply({ error: "Attempt ID is required" }, 400, origin);
    rpcName = "exam_submit_and_score"; rpcArgs = { p_user_id: userId, p_attempt_id: body.attempt_id };
  } else if (action === "start_daily_practice") {
    if (typeof body.competition_id !== "string") return reply({ error: "Competition ID is required" }, 400, origin);
    rpcName = "practice_start_today"; rpcArgs = { p_user_id: userId, p_competition_id: body.competition_id };
  } else if (action === "save_practice_response") {
    if (typeof body.attempt_id !== "string" || typeof body.question_id !== "string" || typeof body.response !== "string")
      return reply({ error: "Invalid practice response" }, 400, origin);
    rpcName = "practice_save_response";
    rpcArgs = { p_user_id: userId, p_attempt_id: body.attempt_id, p_question_id: body.question_id, p_response: body.response };
  } else if (action === "submit_daily_practice") {
    if (typeof body.attempt_id !== "string") return reply({ error: "Attempt ID is required" }, 400, origin);
    rpcName = "practice_submit"; rpcArgs = { p_user_id: userId, p_attempt_id: body.attempt_id };
  } else if (action === "start_paid_practice_session") {
    const mode = body.mode === undefined ? "daily" : body.mode;
    if (mode !== "daily" && mode !== "single") return reply({ error: "Invalid Paid Practice mode" }, 400, origin);
    rpcName = "practice_only_start_session"; rpcArgs = { p_user_id: userId, p_mode: mode };
  } else if (action === "save_paid_practice_response") {
    if (typeof body.session_id !== "string" || typeof body.question_id !== "string" || typeof body.response !== "string") return reply({ error: "Invalid Paid Practice response" }, 400, origin);
    rpcName = "practice_only_save_response"; rpcArgs = { p_user_id: userId, p_session_id: body.session_id, p_question_id: body.question_id, p_response: body.response };
  } else if (action === "submit_paid_practice_session") {
    if (typeof body.session_id !== "string") return reply({ error: "Session ID is required" }, 400, origin);
    rpcName = "practice_only_submit_session"; rpcArgs = { p_user_id: userId, p_session_id: body.session_id };
  } else if (action === "submit_practice_only_payment") {
    if (typeof body.utr_reference !== "string") return reply({ error: "UPI transaction reference is required" }, 400, origin);
    rpcName = "practice_only_submit_payment"; rpcArgs = { p_user_id: userId, p_utr_reference: body.utr_reference };
  } else if (action === "get_practice_only_status") {
    rpcName = "practice_only_my_status"; rpcArgs = { p_user_id: userId };
  } else if (action === "admin_list_practice_only_payments") {
    rpcName = "practice_only_admin_list"; rpcArgs = { p_admin_user_id: userId };
  } else if (action === "admin_review_practice_only_payment") {
    if (typeof body.request_id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.request_id) || !["approved","rejected"].includes(String(body.decision))) return reply({ error: "Invalid payment review request" }, 400, origin);
    rpcName = "practice_only_admin_review"; rpcArgs = { p_admin_user_id: userId, p_request_id: body.request_id, p_decision: body.decision, p_note: typeof body.note === "string" ? body.note.slice(0,1000) : null };
  } else return reply({ error: "Unsupported action" }, 400, origin);
  const { data: result, error: rpcError } = await adminClient.schema("abacus").rpc(rpcName, rpcArgs);
  if (rpcError) {
    const status = rpcError.code === "42501" ? 403 : rpcError.code === "P0002" ? 404 : rpcError.code === "55000" ? 409 : 422;
    return reply({ error: rpcError.message }, status, origin);
  }
  return reply({ ok: true, result }, 200, origin);
});
