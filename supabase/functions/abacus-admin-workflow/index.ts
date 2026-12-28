import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowedOrigins = (Deno.env.get("ABACUS_ALLOWED_ORIGINS") ?? "https://vattams-abacus-championship.pages.dev").split(",").map(v => v.trim()).filter(Boolean);
const isAllowedOrigin = (origin: string) => {
  try {
    const parsed = new URL(origin);
    return parsed.protocol === "https:" && (
      allowedOrigins.includes(origin) ||
      parsed.hostname === "vattams.net" ||
      parsed.hostname.endsWith(".vattams.net") ||
      parsed.hostname === "vattams-abacus-championship.pages.dev" ||
      parsed.hostname.endsWith(".vattams-abacus-championship.pages.dev")
    );
  } catch {
    return false;
  }
};
const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-retry-count, traceparent, tracestate, baggage",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin"
});
const reply = (body: unknown, status: number, origin: string) => new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });
const emailFor = (username: string) => username.toLowerCase() + "@accounts.abacus.invalid";
const validUsername = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9][a-z0-9._-]{2,31}$/.test(v);

Deno.serve(async req => {
  const origin = req.headers.get("origin") ?? "";
  if (req.method === "OPTIONS") return isAllowedOrigin(origin) ? new Response("ok", { headers: cors(origin) }) : new Response("Origin not allowed", { status: 403 });
  if (req.method !== "POST" || !isAllowedOrigin(origin)) return reply({ error: "Origin or method not allowed" }, 403, allowedOrigins[0] ?? "null");

  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return reply({ error: "Server configuration unavailable" }, 500, origin);
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ error: "Invalid JSON" }, 400, origin); }

  // One-time first-admin bootstrap. This is only open while the project has no Auth users.
  if (body.action === "bootstrap_admin") {
    const expected = Deno.env.get("ABACUS_BOOTSTRAP_SECRET");
    const supplied = typeof body.bootstrap_secret === "string" ? body.bootstrap_secret : "";
    if (!expected || supplied.length < 24 || supplied !== expected) return reply({ error: "Invalid bootstrap secret" }, 403, origin);
    const { data: existing } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
    if ((existing?.users?.length ?? 0) > 0) return reply({ error: "Initial setup is already closed. Ask an existing super admin to create accounts." }, 409, origin);
    const username = typeof body.username === "string" ? body.username.toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!validUsername(username) || password.length < 12) return reply({ error: "Username must be 3–32 characters; password must be at least 12 characters." }, 400, origin);
    const { data, error } = await admin.auth.admin.createUser({ email: emailFor(username), password, email_confirm: true, user_metadata: { username, account_type: "super_admin" } });
    if (error || !data.user) return reply({ error: error?.message ?? "Admin creation failed" }, 422, origin);
    const { error: mapError } = await admin.schema("abacus").from("login_accounts").insert({ user_id: data.user.id, username, account_type: "super_admin", is_active: true });
    const { error: roleError } = await admin.schema("abacus").from("staff_roles").insert({ user_id: data.user.id, role: "super_admin" });
    if (mapError || roleError) {
      await admin.auth.admin.deleteUser(data.user.id);
      return reply({ error: "Could not complete secure admin setup. No account was retained." }, 500, origin);
    }
    return reply({ ok: true, message: "Initial super admin created. Store the credentials securely; bootstrap is now permanently closed." }, 200, origin);
  }

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return reply({ error: "Authentication required" }, 401, origin);
  const userClient = createClient(url, anon, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  const user = userData.user;
  if (userError || !user || !user.email_confirmed_at) return reply({ error: "Valid signed-in account required" }, 401, origin);
  const { data: account } = await admin.schema("abacus").from("login_accounts").select("username,account_type,is_active").eq("user_id", user.id).maybeSingle();
  if (!account?.is_active) return reply({ error: "Account is inactive or not provisioned" }, 403, origin);
  const { data: role, error: roleError } = await admin.rpc("abacus_get_active_staff_role", { p_user_id: user.id });
  if (roleError) return reply({ error: "Unable to verify staff authorization" }, 500, origin);
  const action = body.action;
  if (action === "check_access") {
    const allowed = ["super_admin", "competition_admin", "reviewer"].includes(role);
    return reply({ ok: true, authorized: Boolean(allowed), role: allowed ? role : null, username: account.username }, 200, origin);
  }
  if (!role || !["super_admin", "competition_admin", "reviewer"].includes(role)) return reply({ error: "Staff authorization required" }, 403, origin);

  if (action === "create_account") {
    if (role !== "super_admin") return reply({ error: "Only super admin can create accounts" }, 403, origin);
    const username = typeof body.username === "string" ? body.username.toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const type = typeof body.account_type === "string" ? body.account_type : "";
    const validTypes = ["competition_admin", "reviewer", "support", "staff", "student", "participant", "guardian"];
    const contactEmail = typeof body.contact_email === "string" ? body.contact_email.trim().toLowerCase() : null;
    if (!validUsername(username) || password.length < 12 || !validTypes.includes(type) || (type === "guardian" && (!contactEmail || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(contactEmail)))) return reply({ error: "Invalid account details. Guardian accounts require a valid contact email; password must be at least 12 characters." }, 400, origin);
    const { data: created, error: createError } = await admin.auth.admin.createUser({ email: emailFor(username), password, email_confirm: true, user_metadata: { username, account_type: type } });
    if (createError || !created.user) return reply({ error: createError?.message ?? "Account creation failed" }, 422, origin);
    const { error: mapError } = await admin.schema("abacus").from("login_accounts").insert({ user_id: created.user.id, username, account_type: type, contact_email: type === "guardian" ? contactEmail : null, created_by: user.id, is_active: true });
    let roleInsertError: { message: string } | null = null;
    if (["competition_admin", "reviewer", "support"].includes(type)) {
      const { error } = await admin.schema("abacus").from("staff_roles").insert({ user_id: created.user.id, role: type, granted_by: user.id });
      roleInsertError = error;
    }
    if (mapError || roleInsertError) { await admin.auth.admin.deleteUser(created.user.id); return reply({ error: "Account setup failed; the partial account was removed." }, 500, origin); }
    return reply({ ok: true, result: { username, account_type: type } }, 200, origin);
  }

  if (action === "list_accounts") {
    if (role !== "super_admin") return reply({ error: "Only super admin can view accounts" }, 403, origin);
    const { data, error } = await admin.schema("abacus").from("login_accounts").select("user_id,username,account_type,created_at,is_active").order("created_at", { ascending: false }).limit(300);
    if (error) return reply({ error: "Unable to list accounts" }, 500, origin);
    return reply({ ok: true, result: data }, 200, origin);
  }

  if (action === "set_account_active") {
    if (role !== "super_admin") return reply({ error: "Only super admin can change account status" }, 403, origin);
    const targetUserId = typeof body.target_user_id === "string" ? body.target_user_id : "";
    const isActive = body.is_active;
    if (!targetUserId || typeof isActive !== "boolean") return reply({ error: "A target account and valid active status are required" }, 400, origin);
    if (targetUserId === user.id) return reply({ error: "You cannot deactivate your own signed-in account" }, 409, origin);
    const { data: target, error: targetError } = await admin.schema("abacus").from("login_accounts").select("user_id,username,account_type").eq("user_id", targetUserId).maybeSingle();
    if (targetError || !target) return reply({ error: "Account not found" }, 404, origin);
    const { error: authUpdateError } = await admin.auth.admin.updateUserById(targetUserId, { ban_duration: isActive ? "none" : "876000h" });
    if (authUpdateError) return reply({ error: "Could not update authentication status" }, 422, origin);
    const { error: accountUpdateError } = await admin.schema("abacus").from("login_accounts").update({ is_active: isActive }).eq("user_id", targetUserId);
    if (accountUpdateError) {
      await admin.auth.admin.updateUserById(targetUserId, { ban_duration: isActive ? "876000h" : "none" });
      return reply({ error: "Could not save account status; authentication status was rolled back" }, 500, origin);
    }
    return reply({ ok: true, result: { username: target.username, is_active: isActive } }, 200, origin);
  }

  if (action === "reset_account_password") {
    if (role !== "super_admin") return reply({ error: "Only super admin can reset passwords" }, 403, origin);
    const targetUserId = typeof body.target_user_id === "string" ? body.target_user_id : "";
    if (!targetUserId) return reply({ error: "Target account is required" }, 400, origin);
    if (targetUserId === user.id) return reply({ error: "Use your own account security settings to change your password" }, 409, origin);
    const { data: target, error: targetError } = await admin.schema("abacus").from("login_accounts").select("user_id,username,is_active").eq("user_id", targetUserId).maybeSingle();
    if (targetError || !target) return reply({ error: "Account not found" }, 404, origin);
    if (!target.is_active) return reply({ error: "Activate the account before resetting its password" }, 409, origin);
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
    const random = new Uint8Array(24);
    crypto.getRandomValues(random);
    const temporaryPassword = Array.from(random, value => alphabet[value % alphabet.length]).join("");
    const { error: passwordError } = await admin.auth.admin.updateUserById(targetUserId, { password: temporaryPassword });
    if (passwordError) return reply({ error: "Password reset failed" }, 422, origin);
    return reply({ ok: true, result: { username: target.username, temporary_password: temporaryPassword, message: "Temporary password generated. Copy it now and share it securely; it will not be shown again." } }, 200, origin);
  }

  if (action === "save_configuration") {
    if (!["super_admin", "competition_admin"].includes(role)) return reply({ error: "Competition administrator permission required" }, 403, origin);
    const config = body.config, competitionId = body.competition_id ?? null;
    if (!config || typeof config !== "object" || Array.isArray(config) || (competitionId !== null && typeof competitionId !== "string")) return reply({ error: "Invalid competition configuration payload" }, 400, origin);
    const { data, error } = await admin.schema("abacus").rpc("admin_save_competition_configuration", { p_competition_id: competitionId, p_actor_user_id: user.id, p_config: config });
    if (error) return reply({ error: error.message }, 422, origin);
    return reply({ ok: true, result: data }, 200, origin);
  }
  if (action === "review_registration") {
    const id = body.registration_id, decision = body.decision, note = body.note;
    if (typeof id !== "string" || !["approved", "rejected", "needs_information"].includes(String(decision)) || (note !== undefined && typeof note !== "string")) return reply({ error: "Invalid eligibility review payload" }, 400, origin);
    const { data, error } = await admin.schema("abacus").rpc("admin_review_registration", { p_registration_id: id, p_actor_user_id: user.id, p_decision: decision, p_note: typeof note === "string" ? note.slice(0, 1000) : null });
    if (error) return reply({ error: error.message }, 422, origin);
    return reply({ ok: true, result: data }, 200, origin);
  }
  return reply({ error: "Unsupported action" }, 400, origin);
});