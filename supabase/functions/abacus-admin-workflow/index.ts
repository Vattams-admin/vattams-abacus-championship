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
const makeTemporaryPassword = () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = new Uint8Array(24); crypto.getRandomValues(bytes);
  return Array.from(bytes, b => alphabet[b % alphabet.length]).join("");
};
const normalizeWhatsapp = (value: unknown) => {
  const raw = typeof value === "string" ? value.trim() : "";
  let digits = raw.replace(/\D/g, "");
  // Accept common Indian formats: 9876543210, +91 9876543210,
  // 0091 9876543210, and 09876543210.
  if (digits.startsWith("0091")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length === 10) digits = "91" + digits;
  if (digits.length === 12 && digits.startsWith("91") && !/^91[0-5]/.test(digits)) return digits;
  if (digits.length >= 11 && digits.length <= 15 && !digits.startsWith("0")) return digits;
  return null;
};
const whatsappCredentialLink = (phone: string | null, name: string, username: string, password: string) => {
  if (!phone) return null;
  const message = "VATTAMS Abacus Beads Championship\n" +
    "Hello " + name + ", your account is ready.\n" +
    "Name: " + name + "\n" +
    "Username: " + username + "\n" +
    "Temporary password: " + password + "\n" +
    "Login: https://abacus.vattams.net/guardian\n" +
    "Please sign in and change your password after your first login. Keep these credentials private.";
  return "https://wa.me/" + phone + "?text=" + encodeURIComponent(message);
};
const transliterateTamil = (value: string) => {
  const letters: Record<string, string> = {
    "அ":"a","ஆ":"aa","இ":"i","ஈ":"ee","உ":"u","ஊ":"oo","எ":"e","ஏ":"ae","ஐ":"ai","ஒ":"o","ஓ":"oa","ஔ":"au","ஃ":"h",
    "க":"k","ங":"ng","ச":"ch","ஞ":"nj","ட":"t","ண":"n","த":"th","ந":"n","ப":"p","ம":"m","ய":"y","ர":"r","ல":"l","வ":"v","ழ":"zh","ள":"l","ற":"tr","ன":"n","ஜ":"j","ஷ":"sh","ஸ":"s","ஹ":"h",
    "ா":"aa","ி":"i","ீ":"ee","ு":"u","ூ":"oo","ெ":"e","ே":"ae","ை":"ai","ொ":"o","ோ":"oa","ௌ":"au"
  };
  let out = "";
  for (const char of value) {
    if (char === "்") { out = out.replace(/a$/, ""); continue; }
    if (letters[char]) {
      const sound = letters[char];
      if (["ா","ி","ீ","ு","ூ","ெ","ே","ை","ொ","ோ","ௌ"].includes(char)) out = out.replace(/a$/, "") + sound;
      else if (["க","ங","ச","ஞ","ட","ண","த","ந","ப","ம","ய","ர","ல","வ","ழ","ள","ற","ன","ஜ","ஷ","ஸ","ஹ"].includes(char)) out += sound + "a";
      else out += sound;
    } else if (/[a-z0-9]/i.test(char)) out += char.toLowerCase();
    else out += ".";
  }
  return out;
};
const makeUsernameBase = (name: string) => {
  const latin = transliterateTamil(name).normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  const cleaned = latin.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "");
  return (cleaned || "user").slice(0, 24).replace(/[.]$/g, "") || "user";
};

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
    const allowed = ["super_admin", "competition_admin", "reviewer", "account_creator", "support"].includes(role);
    return reply({ ok: true, authorized: Boolean(allowed), role: allowed ? role : null, username: account.username }, 200, origin);
  }
  if (!role || !["super_admin", "competition_admin", "reviewer", "account_creator", "support"].includes(role)) return reply({ error: "Staff authorization required" }, 403, origin);


  const isUuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
  if (action === "list_result_candidates") {
    if (!["super_admin", "competition_admin", "reviewer"].includes(role)) return reply({ error: "Result review permission required" }, 403, origin);
    if (!isUuid(body.competition_id)) return reply({ error: "Valid competition ID is required" }, 400, origin);
    const { data, error } = await admin.schema("abacus").rpc("admin_list_result_candidates", { p_actor_user_id: user.id, p_competition_id: body.competition_id });
    if (error) return reply({ error: error.message }, 422, origin);
    return reply({ ok: true, result: data ?? [] }, 200, origin);
  }
  if (action === "review_result") {
    if (!["super_admin", "competition_admin"].includes(role)) return reply({ error: "Only Competition Admin or Super Admin can moderate results" }, 403, origin);
    if (!isUuid(body.attempt_id) || !["approve", "withhold", "correct", "revoke"].includes(String(body.decision))) return reply({ error: "Invalid result review request" }, 400, origin);
    if (body.reason !== undefined && (typeof body.reason !== "string" || body.reason.length > 1000)) return reply({ error: "Invalid review reason" }, 400, origin);
    if (body.decision === "correct" && (typeof body.corrected_score !== "number" || !Number.isFinite(body.corrected_score) || body.corrected_score < 0)) return reply({ error: "A valid corrected score is required" }, 400, origin);
    if (body.decision !== "correct" && body.corrected_score !== undefined) return reply({ error: "Corrected score is only valid for a correction" }, 400, origin);
    const { data, error } = await admin.schema("abacus").rpc("admin_review_result", {
      p_actor_user_id: user.id, p_attempt_id: body.attempt_id, p_decision: body.decision,
      p_reason: typeof body.reason === "string" ? body.reason.trim() : null,
      p_corrected_score: body.decision === "correct" ? body.corrected_score : null
    });
    if (error) return reply({ error: error.message }, error.code === "42501" ? 403 : error.code === "P0002" ? 404 : 422, origin);
    return reply({ ok: true, result: data }, 200, origin);
  }
  if (action === "publish_results") {
    if (!["super_admin", "competition_admin"].includes(role)) return reply({ error: "Only Competition Admin or Super Admin can publish results" }, 403, origin);
    if (!isUuid(body.competition_id)) return reply({ error: "Valid competition ID is required" }, 400, origin);
    const { data, error } = await admin.schema("abacus").rpc("admin_publish_results", { p_actor_user_id: user.id, p_competition_id: body.competition_id });
    if (error) return reply({ error: error.message }, error.code === "42501" ? 403 : error.code === "55000" ? 409 : 422, origin);
    return reply({ ok: true, result: data }, 200, origin);
  }

  if (action === "get_payment_reconciliation") {
    if (!["super_admin", "competition_admin"].includes(role)) return reply({ error: "Only Super Admin or Competition Admin can view payment reconciliation" }, 403, origin);
    const competitionId = "0e9bd1aa-9380-41e7-81fb-94b094448a72";
    const { data: payments, error } = await admin.schema("abacus").from("registration_payments")
      .select("registration_id,payment_stage,amount_inr,status,provider_reference")
      .eq("competition_id", competitionId).limit(5000);
    if (error) return reply({ error: "Unable to load payment reconciliation data" }, 500, origin);
    const byRegistration = new Map<string, { prebookingVerified: boolean; balanceVerified: boolean }>();
    const stageStats = {
      prebooking: { verifiedCount: 0, verifiedAmount: 0, pendingCount: 0, rejectedCount: 0 },
      balance: { verifiedCount: 0, verifiedAmount: 0, pendingCount: 0, rejectedCount: 0 }
    };
    const referenceCounts = new Map<string, number>();
    let amountMismatchCount = 0;
    let verifiedTotalInr = 0;
    for (const payment of payments ?? []) {
      const stage = payment.payment_stage === "prebooking" ? "prebooking" : payment.payment_stage === "balance" ? "balance" : null;
      if (!stage) continue;
      const expectedAmount = stage === "prebooking" ? 399 : 799;
      if (Number(payment.amount_inr) !== expectedAmount) amountMismatchCount++;
      const current = byRegistration.get(payment.registration_id) ?? { prebookingVerified: false, balanceVerified: false };
      if (payment.status === "verified") {
        current[stage === "prebooking" ? "prebookingVerified" : "balanceVerified"] = true;
        stageStats[stage].verifiedCount++;
        stageStats[stage].verifiedAmount += Number(payment.amount_inr) || 0;
        verifiedTotalInr += Number(payment.amount_inr) || 0;
      } else if (payment.status === "pending") stageStats[stage].pendingCount++;
      else if (payment.status === "rejected") stageStats[stage].rejectedCount++;
      byRegistration.set(payment.registration_id, current);
      const reference = typeof payment.provider_reference === "string" ? payment.provider_reference.trim().toUpperCase().replace(/\s+/g, "") : "";
      if (reference.length >= 5) referenceCounts.set(reference, (referenceCounts.get(reference) ?? 0) + 1);
    }
    const records = [...byRegistration.values()];
    const prebookingVerifiedRegistrations = records.filter(x => x.prebookingVerified).length;
    const fullyPaidCount = records.filter(x => x.prebookingVerified && x.balanceVerified).length;
    const balanceDueCount = records.filter(x => x.prebookingVerified && !x.balanceVerified).length;
    const duplicateReferenceGroups = [...referenceCounts.values()].filter(count => count > 1).length;
    return reply({ ok: true, result: {
      paymentRecordCount: (payments ?? []).length,
      prebooking: stageStats.prebooking,
      balance: stageStats.balance,
      prebookingVerifiedRegistrations,
      fullyPaidCount,
      balanceDueCount,
      expectedTotalInr: prebookingVerifiedRegistrations * 1198,
      verifiedTotalInr,
      outstandingBalanceInr: balanceDueCount * 799,
      duplicateReferenceGroups,
      amountMismatchCount,
      reconciledAt: new Date().toISOString(),
      scope: "R2 registrations with payment records only; ₹399 pre-booking + ₹799 balance = ₹1,198 total"
    } }, 200, origin);
  }

  if (action === "get_exam_control_room") {
    if (!["super_admin","competition_admin"].includes(role)) return reply({ error: "Competition administrator permission required" }, 403, origin);
    const competitionId = "0e9bd1aa-9380-41e7-81fb-94b094448a72";
    const { data: attempts, error } = await admin.schema("abacus").from("exam_attempts")
      .select("id,registration_id,age_group_id,status,started_at,deadline_at,last_heartbeat_at,submitted_at,final_score")
      .eq("competition_id", competitionId)
      .in("status", ["in_progress","submitted","expired","under_review","scored","approved"])
      .order("started_at", { ascending: false }).limit(500);
    if (error) return reply({ error: "Unable to load exam control room" }, 500, origin);
    const registrationIds = [...new Set((attempts ?? []).map((item: any) => item.registration_id))];
    const groupIds = [...new Set((attempts ?? []).map((item: any) => item.age_group_id))];
    const [registrationsResult, groupsResult] = await Promise.all([
      registrationIds.length ? admin.schema("abacus").from("registrations").select("id,student_display_name,public_registration_id,batch_no,age_group_id").in("id", registrationIds) : Promise.resolve({ data: [], error: null }),
      groupIds.length ? admin.schema("abacus").from("age_groups").select("id,label").in("id", groupIds) : Promise.resolve({ data: [], error: null })
    ]);
    if (registrationsResult.error || groupsResult.error) return reply({ error: "Unable to load exam session participant details" }, 500, origin);
    const registrationMap = new Map((registrationsResult.data ?? []).map((item: any) => [item.id, item]));
    const groupMap = new Map((groupsResult.data ?? []).map((item: any) => [item.id, item.label]));
    const now = Date.now();
    const sessions = (attempts ?? []).map((item: any) => {
      const registration = registrationMap.get(item.registration_id) as any;
      const heartbeatAgeSeconds = item.last_heartbeat_at ? Math.max(0, Math.floor((now - new Date(item.last_heartbeat_at).getTime()) / 1000)) : null;
      const secondsUntilDeadline = item.deadline_at ? Math.floor((new Date(item.deadline_at).getTime() - now) / 1000) : null;
      return {
        attempt_id: item.id, student_display_name: registration?.student_display_name ?? "Participant",
        public_registration_id: registration?.public_registration_id ?? null, batch_no: registration?.batch_no ?? null,
        age_group_label: groupMap.get(item.age_group_id) ?? "Age group",
        status: item.status, started_at: item.started_at, deadline_at: item.deadline_at,
        last_heartbeat_at: item.last_heartbeat_at, heartbeat_age_seconds: heartbeatAgeSeconds,
        seconds_until_deadline: secondsUntilDeadline,
        stale_heartbeat: item.status === "in_progress" && (heartbeatAgeSeconds === null || heartbeatAgeSeconds > 120)
      };
    });
    return reply({ ok: true, result: {
      sessions, active_count: sessions.filter((item: any) => item.status === "in_progress").length,
      stale_heartbeat_count: sessions.filter((item: any) => item.stale_heartbeat).length,
      loaded_at: new Date(now).toISOString(), scope: "Server session metadata only; question and answer content excluded"
    } }, 200, origin);
  }

  if (action === "list_hall_ticket_candidates") {
    if (!["super_admin","competition_admin","support"].includes(role)) return reply({ error: "Hall ticket access denied" }, 403, origin);
    const competitionId = "0e9bd1aa-9380-41e7-81fb-94b094448a72";
    const { data, error } = await admin.schema("abacus").rpc("admin_list_hall_ticket_candidates", { p_actor_user_id: user.id, p_competition_id: competitionId });
    if (error) return reply({ error: error.message }, error.code === "42501" ? 403 : 422, origin);
    return reply({ ok: true, result: data ?? [] }, 200, origin);
  }
  if (action === "issue_hall_tickets") {
    if (!["super_admin","competition_admin"].includes(role)) return reply({ error: "Only Competition Admin or Super Admin can issue hall tickets" }, 403, origin);
    const competitionId = "0e9bd1aa-9380-41e7-81fb-94b094448a72";
    const { data, error } = await admin.schema("abacus").rpc("admin_issue_hall_tickets", { p_actor_user_id: user.id, p_competition_id: competitionId });
    if (error) return reply({ error: error.message }, error.code === "42501" ? 403 : 422, origin);
    return reply({ ok: true, result: data }, 200, origin);
  }
  if (action === "check_in_hall_ticket") {
    if (!["super_admin","competition_admin","support"].includes(role)) return reply({ error: "Attendance check-in permission required" }, 403, origin);
    const ticketNumber = typeof body.ticket_number === "string" ? body.ticket_number.trim() : "";
    const method = body.method === "qr" ? "qr" : "manual";
    if (ticketNumber.length < 12 || ticketNumber.length > 80) return reply({ error: "Enter a valid hall ticket number" }, 400, origin);
    const { data, error } = await admin.schema("abacus").rpc("admin_check_in_hall_ticket", {
      p_actor_user_id: user.id, p_ticket_number: ticketNumber, p_method: method
    });
    if (error) return reply({ error: error.message }, error.code === "42501" ? 403 : error.code === "P0002" ? 404 : 422, origin);
    return reply({ ok: true, result: data }, 200, origin);
  }
  if (action === "list_attendance") {
    if (!["super_admin","competition_admin","support"].includes(role)) return reply({ error: "Attendance access denied" }, 403, origin);
    const competitionId = "0e9bd1aa-9380-41e7-81fb-94b094448a72";
    const { data, error } = await admin.schema("abacus").rpc("admin_list_attendance", { p_actor_user_id: user.id, p_competition_id: competitionId });
    if (error) return reply({ error: error.message }, error.code === "42501" ? 403 : 422, origin);
    return reply({ ok: true, result: data ?? [] }, 200, origin);
  }

  if (action === "create_pending_account") {
    if (role !== "account_creator") return reply({ error: "Only an account creator can submit staff or participant requests" }, 403, origin);
    const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    const type = typeof body.account_type === "string" ? body.account_type : "";
    const phone = normalizeWhatsapp(body.whatsapp_phone);
    if (["participant", "student"].includes(type)) return reply({ error: "Student / Participant accounts are created automatically only after Guardian pre-booking payment is verified." }, 403, origin);
    if (!validUsername(username) || !["staff", "participant"].includes(type) || !phone) {
      return reply({ error: "Enter a valid username, Staff or Participant type, and WhatsApp number." }, 400, origin);
    }
    const { data: existing } = await admin.schema("abacus").from("login_accounts").select("user_id").eq("username", username).maybeSingle();
    if (existing) return reply({ error: "That username is already in use. Choose another username." }, 409, origin);
    const { data: duplicate } = await admin.schema("abacus").from("pending_accounts").select("id").eq("username", username).eq("status", "pending").maybeSingle();
    if (duplicate) return reply({ error: "A request for that username is already pending." }, 409, origin);
    const { data, error } = await admin.schema("abacus").from("pending_accounts").insert({
      username, account_type: type, whatsapp_phone: phone, created_by: user.id
    }).select("id,username,account_type,whatsapp_phone,status,created_at").single();
    if (error || !data) return reply({ error: "Could not save the account request." }, 422, origin);
    return reply({ ok: true, result: data, message: "Request submitted. A Super Admin must approve it before login credentials are created." }, 200, origin);
  }

  if (action === "list_pending_accounts") {
    if (role !== "super_admin") return reply({ error: "Only super admin can view pending account requests" }, 403, origin);
    const { data, error } = await admin.schema("abacus").from("pending_accounts")
      .select("id,username,account_type,whatsapp_phone,created_by,created_at,status")
      .eq("status", "pending").order("created_at", { ascending: true }).limit(200);
    if (error) return reply({ error: "Unable to load pending account requests" }, 500, origin);
    return reply({ ok: true, result: data ?? [] }, 200, origin);
  }

  if (action === "approve_pending_account") {
    if (role !== "super_admin") return reply({ error: "Only super admin can approve account requests" }, 403, origin);
    const pendingId = typeof body.pending_id === "string" ? body.pending_id : "";
    if (!pendingId) return reply({ error: "Pending request ID is required" }, 400, origin);
    const { data: pending, error: pendingError } = await admin.schema("abacus").from("pending_accounts")
      .select("id,username,account_type,whatsapp_phone,status,created_by")
      .eq("id", pendingId).maybeSingle();
    if (pendingError || !pending) return reply({ error: "Pending account request not found" }, 404, origin);
    if (pending.status !== "pending") return reply({ error: "This request has already been processed" }, 409, origin);
    if (pending.account_type === "participant") return reply({ error: "Participant accounts are created only after verified Guardian pre-booking payment. Reject this legacy request." }, 403, origin);
    const { data: existing } = await admin.schema("abacus").from("login_accounts").select("user_id").eq("username", pending.username).maybeSingle();
    if (existing) return reply({ error: "Username is already in use. Reject this request and ask the creator to submit a different username." }, 409, origin);
    const temporaryPassword = makeTemporaryPassword();
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: emailFor(pending.username), password: temporaryPassword, email_confirm: true,
      user_metadata: { username: pending.username, account_type: pending.account_type, must_change_password: true }
    });
    if (createError || !created.user) return reply({ error: createError?.message ?? "Account creation failed" }, 422, origin);
    const { error: mapError } = await admin.schema("abacus").from("login_accounts").insert({
      user_id: created.user.id, username: pending.username, account_type: pending.account_type,
      whatsapp_phone: pending.whatsapp_phone, created_by: pending.created_by, is_active: true
    });
    if (mapError) {
      await admin.auth.admin.deleteUser(created.user.id);
      return reply({ error: "Account setup failed; the partial Auth account was removed." }, 500, origin);
    }
    if (pending.account_type === "staff") {
      const { error: staffRoleError } = await admin.schema("abacus").from("staff_roles").insert({
        user_id: created.user.id, role: "support", granted_by: user.id
      });
      if (staffRoleError) {
        await admin.schema("abacus").from("login_accounts").delete().eq("user_id", created.user.id);
        await admin.auth.admin.deleteUser(created.user.id);
        return reply({ error: "Staff role setup failed; the partial account was removed." }, 500, origin);
      }
    }
    const { error: updateError } = await admin.schema("abacus").from("pending_accounts")
      .update({ status: "approved", approved_by: user.id, approved_at: new Date().toISOString() })
      .eq("id", pendingId).eq("status", "pending");
    if (updateError) {
      await admin.schema("abacus").from("staff_roles").delete().eq("user_id", created.user.id);
      await admin.schema("abacus").from("login_accounts").delete().eq("user_id", created.user.id);
      await admin.auth.admin.deleteUser(created.user.id);
      return reply({ error: "Could not finalize approval; the new account was rolled back." }, 500, origin);
    }
    return reply({ ok: true, result: {
      username: pending.username, account_type: pending.account_type, temporary_password: temporaryPassword,
      whatsapp_phone: pending.whatsapp_phone,
      whatsapp_link: whatsappCredentialLink(pending.whatsapp_phone, pending.username, pending.username, temporaryPassword),
      message: "Approved. Copy or send the generated credentials securely."
    } }, 200, origin);
  }

  if (action === "reject_pending_account") {
    if (role !== "super_admin") return reply({ error: "Only super admin can reject account requests" }, 403, origin);
    const pendingId = typeof body.pending_id === "string" ? body.pending_id : "";
    if (!pendingId) return reply({ error: "Pending request ID is required" }, 400, origin);
    const { data, error } = await admin.schema("abacus").from("pending_accounts")
      .update({ status: "rejected", approved_by: user.id, approved_at: new Date().toISOString() })
      .eq("id", pendingId).eq("status", "pending").select("id,username,status").maybeSingle();
    if (error || !data) return reply({ error: "Request not found or already processed" }, 409, origin);
    return reply({ ok: true, result: data, message: "Account request rejected." }, 200, origin);
  }

  if (action === "create_account") {
    if (role !== "super_admin") return reply({ error: "Only super admin can create accounts" }, 403, origin);
    const displayName = typeof body.display_name === "string" ? body.display_name.trim().replace(/\\s+/g, " ") : "";
    const type = typeof body.account_type === "string" ? body.account_type : "";
    const validTypes = ["competition_admin", "reviewer", "support", "staff", "student", "participant", "guardian"];
    if (type === "participant") return reply({ error: "Participant accounts are created automatically only after Guardian pre-booking payment is verified." }, 403, origin);
    const contactEmail = typeof body.contact_email === "string" ? body.contact_email.trim().toLowerCase() : null;
    const phone = normalizeWhatsapp(body.whatsapp_phone);
    const practiceAgeGroupId = typeof body.practice_age_group_id === "string" ? body.practice_age_group_id : "";
    let practiceAgeGroup: { id: string; label: string } | null = null;
    if (type === "student") {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(practiceAgeGroupId)) return reply({ error: "Select a Paid Practice age group." }, 400, origin);
      const { data: group, error: groupError } = await admin.schema("abacus").from("age_groups").select("id,label").eq("id", practiceAgeGroupId).maybeSingle();
      if (groupError || !group) return reply({ error: "Selected Paid Practice age group was not found." }, 400, origin);
      practiceAgeGroup = group;
    }
    if (displayName.length < 2 || displayName.length > 100 || !validTypes.includes(type) || !phone || (type === "guardian" && (!contactEmail || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(contactEmail)))) {
      return reply({ error: "Enter a valid full name and WhatsApp number. Guardian accounts also require a valid contact email." }, 400, origin);
    }
    const baseName = makeUsernameBase(displayName);
    let username = "";
    for (let attempt = 0; attempt < 30; attempt++) {
      const suffix = attempt === 0 ? "" : "." + (100 + Math.floor(Math.random() * 900)) + (attempt > 1 ? attempt : "");
      const candidate = (baseName.slice(0, 31 - suffix.length) + suffix).slice(0, 32);
      const { data: exists } = await admin.schema("abacus").from("login_accounts").select("user_id").eq("username", candidate).maybeSingle();
      if (!exists) { username = candidate; break; }
    }
    if (!username) return reply({ error: "Could not generate a unique username. Try again." }, 409, origin);
    const password = makeTemporaryPassword();
    const { data: created, error: createError } = await admin.auth.admin.createUser({ email: emailFor(username), password, email_confirm: true, user_metadata: { username, display_name: displayName, account_type: type, must_change_password: true } });
    if (createError || !created.user) return reply({ error: createError?.message ?? "Account creation failed" }, 422, origin);
    const { error: mapError } = await admin.schema("abacus").from("login_accounts").insert({ user_id: created.user.id, username, display_name: displayName, whatsapp_phone: phone, account_type: type, contact_email: type === "guardian" ? contactEmail : null, created_by: user.id, is_active: true });
    let profileInsertError: { message: string } | null = null;
    if (!mapError && type === "student" && practiceAgeGroup) {
      const { error } = await admin.schema("abacus").from("practice_only_profiles").insert({ user_id: created.user.id, age_group_id: practiceAgeGroup.id });
      profileInsertError = error;
    }
    let roleInsertError: { message: string } | null = null;
    if (["competition_admin", "reviewer", "support"].includes(type)) {
      const { error } = await admin.schema("abacus").from("staff_roles").insert({ user_id: created.user.id, role: type, granted_by: user.id });
      roleInsertError = error;
    }
    if (mapError || profileInsertError || roleInsertError) { await admin.auth.admin.deleteUser(created.user.id); return reply({ error: "Account setup failed; the partial account was removed." }, 500, origin); }
    return reply({ ok: true, result: { display_name: displayName, username, temporary_password: password, whatsapp_phone: phone, whatsapp_link: whatsappCredentialLink(phone, displayName, username, password), account_type: type, practice_age_group: practiceAgeGroup?.label ?? null } }, 200, origin);
  }

  if (action === "list_accounts") {
    if (role !== "super_admin") return reply({ error: "Only super admin can view accounts" }, 403, origin);
    const { data, error } = await admin.schema("abacus").from("login_accounts").select("user_id,username,display_name,whatsapp_phone,account_type,created_at,is_active").order("created_at", { ascending: false }).limit(300);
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
    const { data: target, error: targetError } = await admin.schema("abacus").from("login_accounts").select("user_id,username,display_name,whatsapp_phone,is_active").eq("user_id", targetUserId).maybeSingle();
    if (targetError || !target) return reply({ error: "Account not found" }, 404, origin);
    if (!target.is_active) return reply({ error: "Activate the account before resetting its password" }, 409, origin);
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
    const random = new Uint8Array(24);
    crypto.getRandomValues(random);
    const temporaryPassword = Array.from(random, value => alphabet[value % alphabet.length]).join("");
    const { data: currentAuth } = await admin.auth.admin.getUserById(targetUserId);
    const { error: passwordError } = await admin.auth.admin.updateUserById(targetUserId, { password: temporaryPassword, user_metadata: { ...(currentAuth.user?.user_metadata ?? {}), must_change_password: true } });
    if (passwordError) return reply({ error: "Password reset failed" }, 422, origin);

    // Verify the exact credential with GoTrue before returning it to the administrator.
    // This prevents a successful Admin API update response from being mistaken for a usable login.
    const verifier = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    const { data: verifiedLogin, error: verificationError } = await verifier.auth.signInWithPassword({
      email: emailFor(target.username),
      password: temporaryPassword
    });
    const credentialVerified = !verificationError && verifiedLogin.user?.id === targetUserId;
    await verifier.auth.signOut().catch(() => ({ error: null }));
    if (!credentialVerified) {
      return reply({ error: "Password update was accepted but login verification failed. Do not share this credential; contact technical support." }, 502, origin);
    }
    return reply({ ok: true, result: { username: target.username, display_name: target.display_name ?? target.username, temporary_password: temporaryPassword, credential_verified: true, whatsapp_phone: target.whatsapp_phone, whatsapp_link: whatsappCredentialLink(target.whatsapp_phone, target.display_name ?? target.username, target.username, temporaryPassword), message: "Temporary password generated and verified against live Auth login. Copy it now and share it securely; it will not be shown again." } }, 200, origin);
  }

  if (action === "save_account_contact") {
    if (role !== "super_admin") return reply({ error: "Only super admin can update account contact details" }, 403, origin);
    const targetUserId = typeof body.target_user_id === "string" ? body.target_user_id : "";
    const phone = normalizeWhatsapp(body.whatsapp_phone);
    const displayName = typeof body.display_name === "string" ? body.display_name.trim().replace(/\\s+/g, " ") : "";
    if (!targetUserId || !phone || displayName.length < 2 || displayName.length > 100) return reply({ error: "Enter a valid name and WhatsApp number" }, 400, origin);
    const { data, error } = await admin.schema("abacus").from("login_accounts").update({ whatsapp_phone: phone, display_name: displayName }).eq("user_id", targetUserId).select("username,display_name,whatsapp_phone").maybeSingle();
    if (error || !data) return reply({ error: "Could not update account WhatsApp number" }, 422, origin);
    return reply({ ok: true, result: data }, 200, origin);
  }

  if (action === "list_pending_registration_payments") {
    if (!["super_admin", "competition_admin"].includes(role)) return reply({ error: "Only Super Admin or Competition Admin can review payments" }, 403, origin);
    const { data, error } = await admin.schema("abacus").from("registration_payments")
      .select("id,registration_id,payment_stage,amount_inr,provider_reference,status,submitted_at,registrations!inner(student_display_name,date_of_birth,batch_no)")
      .eq("competition_id", "0e9bd1aa-9380-41e7-81fb-94b094448a72")
      .eq("status", "pending").order("submitted_at", { ascending: true }).limit(300);
    if (error) return reply({ error: "Unable to load pending payment submissions" }, 500, origin);
    return reply({ ok: true, result: data ?? [] }, 200, origin);
  }

  if (action === "review_registration_payment") {
    if (!["super_admin", "competition_admin"].includes(role)) return reply({ error: "Only Super Admin or Competition Admin can verify payments" }, 403, origin);
    const paymentId = typeof body.payment_id === "string" ? body.payment_id : "";
    const decision = body.decision;
    const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(paymentId) || !["verified", "rejected"].includes(String(decision))) {
      return reply({ error: "A valid payment ID and verify/reject decision are required" }, 400, origin);
    }
    const { data: current, error: currentError } = await admin.schema("abacus").from("registration_payments")
      .select("id,registration_id,competition_id,payment_stage,amount_inr,provider_reference,status,payer_user_id")
      .eq("id", paymentId).maybeSingle();
    if (currentError || !current) return reply({ error: "Payment submission not found" }, 404, origin);
    if (current.competition_id !== "0e9bd1aa-9380-41e7-81fb-94b094448a72") return reply({ error: "This payment does not belong to R2" }, 409, origin);
    if (current.status !== "pending") return reply({ error: "This payment has already been reviewed" }, 409, origin);

    let createdParticipant: { id: string; username: string; password: string; name: string; phone: string | null } | null = null;
    if (decision === "verified" && current.payment_stage === "prebooking") {
      const { data: registration, error: registrationError } = await admin.schema("abacus").from("registrations")
        .select("id,competition_id,student_user_id,guardian_user_id,student_display_name,batch_no")
        .eq("id", current.registration_id).maybeSingle();
      if (registrationError || !registration) return reply({ error: "Linked registration could not be loaded." }, 500, origin);
      if (!registration.student_user_id) {
        const { data: guardian } = await admin.schema("abacus").from("login_accounts")
          .select("whatsapp_phone").eq("user_id", current.payer_user_id).eq("account_type", "guardian").maybeSingle();
        const { data: batches, error: batchError } = await admin.schema("abacus").from("competition_batches")
          .select("batch_no,starts_at").eq("competition_id", current.competition_id).order("starts_at", { ascending: true });
        if (batchError || !batches?.length) return reply({ error: "No competition batch is configured; payment has not been verified." }, 409, origin);
        const loads = await Promise.all(batches.map(async (batch: { batch_no: number; starts_at: string }) => {
          const countResult = await admin.schema("abacus").from("registrations").select("id", { count: "exact", head: true })
            .eq("competition_id", current.competition_id).eq("batch_no", batch.batch_no);
          if (countResult.error) throw new Error("Could not calculate batch availability.");
          return { ...batch, count: countResult.count ?? 0 };
        }));
        loads.sort((a, b) => a.count - b.count || a.starts_at.localeCompare(b.starts_at));
        const chosenBatch = loads[0].batch_no;
        const base = makeUsernameBase(registration.student_display_name);
        let username = "";
        for (let attempt = 0; attempt < 40; attempt++) {
          const suffix = attempt === 0 ? "" : "." + (100 + Math.floor(Math.random() * 900)) + (attempt > 1 ? attempt : "");
          const candidate = (base.slice(0, 32 - suffix.length) + suffix).slice(0, 32);
          const { data: found } = await admin.schema("abacus").from("login_accounts").select("user_id").eq("username", candidate).maybeSingle();
          if (!found) { username = candidate; break; }
        }
        if (!username) return reply({ error: "Could not allocate a Participant username. Payment remains pending verification." }, 409, origin);
        const password = makeTemporaryPassword();
        const { data: authCreated, error: authCreateError } = await admin.auth.admin.createUser({
          email: emailFor(username), password, email_confirm: true,
          user_metadata: { username, display_name: registration.student_display_name, account_type: "participant", must_change_password: true }
        });
        if (authCreateError || !authCreated.user) return reply({ error: "Participant account creation failed; payment remains pending verification." }, 422, origin);
        const { error: accountInsertError } = await admin.schema("abacus").from("login_accounts").insert({
          user_id: authCreated.user.id, username, display_name: registration.student_display_name,
          account_type: "participant", created_by: user.id, is_active: true
        });
        if (accountInsertError) {
          await admin.auth.admin.deleteUser(authCreated.user.id);
          return reply({ error: "Participant account setup failed; partial account was rolled back and payment remains pending." }, 500, origin);
        }
        const { data: registrationUpdate, error: registrationUpdateError } = await admin.schema("abacus").from("registrations")
          .update({ student_user_id: authCreated.user.id, batch_no: chosenBatch, updated_at: new Date().toISOString() })
          .eq("id", registration.id).is("student_user_id", null).select("id").maybeSingle();
        if (registrationUpdateError || !registrationUpdate) {
          await admin.schema("abacus").from("login_accounts").delete().eq("user_id", authCreated.user.id);
          await admin.auth.admin.deleteUser(authCreated.user.id);
          return reply({ error: "Participant account could not be linked; account was rolled back and payment remains pending." }, 500, origin);
        }
        createdParticipant = { id: authCreated.user.id, username, password, name: registration.student_display_name, phone: guardian?.whatsapp_phone ?? null };
      }
    }

    const now = new Date().toISOString();
    const patch = decision === "verified"
      ? { status: "verified", verified_by: user.id, verified_at: now, admin_note: note || null }
      : { status: "rejected", admin_note: note || "Payment reference could not be verified." };
    const { data: updated, error: updateError } = await admin.schema("abacus").from("registration_payments")
      .update(patch).eq("id", paymentId).eq("status", "pending")
      .select("id,registration_id,payment_stage,amount_inr,status,verified_by,verified_at,admin_note").maybeSingle();
    if (updateError || !updated) {
      if (createdParticipant) {
        await admin.schema("abacus").from("registrations").update({ student_user_id: null, batch_no: null }).eq("id", current.registration_id).eq("student_user_id", createdParticipant.id);
        await admin.schema("abacus").from("login_accounts").delete().eq("user_id", createdParticipant.id);
        await admin.auth.admin.deleteUser(createdParticipant.id);
      }
      return reply({ error: "Could not save the payment review. Any newly created Participant account was rolled back." }, 422, origin);
    }
    const { error: auditError } = await admin.schema("abacus").from("audit_events").insert({
      actor_user_id: user.id, actor_kind: "staff",
      action: decision === "verified" ? "registration_payment_verified" : "registration_payment_rejected",
      entity_type: "registration_payment", entity_id: paymentId,
      metadata: { registration_id: current.registration_id, payment_stage: current.payment_stage, amount_inr: current.amount_inr, provider_reference: current.provider_reference, admin_note: note || null, participant_account_created: !!createdParticipant }
    });
    if (auditError) return reply({ error: "Payment status was updated, but the audit record could not be saved. Contact the super admin." }, 500, origin);
    const credentialLink = createdParticipant ? whatsappCredentialLink(createdParticipant.phone, createdParticipant.name, createdParticipant.username, createdParticipant.password) : null;
    return reply({
      ok: true, result: updated,
      participant_account_created: !!createdParticipant,
      participant_username: createdParticipant?.username ?? null,
      participant_batch_no: createdParticipant ? (await admin.schema("abacus").from("registrations").select("batch_no").eq("id", current.registration_id).single()).data?.batch_no ?? null : null,
      guardian_whatsapp_credentials_link: credentialLink,
      message: decision === "verified"
        ? (createdParticipant ? "Payment verified. Participant account created and batch allocated. Send the credentials to the Guardian through WhatsApp." : "Payment verified successfully.")
        : "Payment rejected. The Guardian must contact support before resubmitting."
    }, 200, origin);
  }

  if (action === "list_registration_support_leads") {
    if (!["super_admin", "competition_admin", "reviewer", "support"].includes(role)) return reply({ error: "Support lead access denied" }, 403, origin);
    const { data, error } = await admin.schema("abacus").from("registration_support_leads")
      .select("id,full_name,mobile_number,age_years,email,status,created_at")
      .order("created_at", { ascending: false }).limit(200);
    if (error) return reply({ error: "Unable to load registration enquiries" }, 500, origin);
    return reply({ ok: true, result: data ?? [] }, 200, origin);
  }

  if (action === "save_configuration") {
    if (!["super_admin", "competition_admin"].includes(role)) return reply({ error: "Competition administrator permission required" }, 403, origin);
    const config = body.config, competitionId = body.competition_id ?? null;
    if (!config || typeof config !== "object" || Array.isArray(config) || (competitionId !== null && typeof competitionId !== "string")) return reply({ error: "Invalid competition configuration payload" }, 400, origin);
    const { data, error } = await admin.schema("abacus").rpc("admin_save_competition_configuration", { p_competition_id: competitionId, p_actor_user_id: user.id, p_config: config });
    if (error) return reply({ error: error.message }, 422, origin);
    return reply({ ok: true, result: data }, 200, origin);
  }

  if (action === "list_approved_registrations") {
    if (!["super_admin", "competition_admin"].includes(role)) return reply({ error: "Competition administrator permission required" }, 403, origin);
    const competitionId = "0e9bd1aa-9380-41e7-81fb-94b094448a72";
    const { data: rows, error } = await admin.schema("abacus").from("registrations")
      .select("id,student_display_name,date_of_birth,batch_no,age_group_id")
      .eq("competition_id", competitionId)
      .eq("eligibility_status", "approved")
      .order("created_at", { ascending: true }).limit(1000);
    if (error) return reply({ error: "Unable to load approved registrations: " + error.message }, 500, origin);
    const { data: groups, error: groupsError } = await admin.schema("abacus").from("age_groups")
      .select("id,code,label").eq("competition_id", competitionId);
    if (groupsError) return reply({ error: "Unable to load age-group labels: " + groupsError.message }, 500, origin);
    const groupMap = new Map((groups ?? []).map((group: any) => [group.id, group]));
    const registrations = (rows ?? []).map((row: any) => ({ ...row, age_group: groupMap.get(row.age_group_id) ?? null }));
    return reply({ ok: true, result: { registrations } }, 200, origin);
  }

  if (action === "assign_registration_batch") {
    if (!["super_admin", "competition_admin"].includes(role)) return reply({ error: "Competition administrator permission required" }, 403, origin);
    const registrationId = body.registration_id;
    const batchNo = body.batch_no;
    const competitionId = "0e9bd1aa-9380-41e7-81fb-94b094448a72";
    if (!isUuid(registrationId) || !Number.isInteger(batchNo) || Number(batchNo) < 1 || Number(batchNo) > 6)
      return reply({ error: "Valid registration ID and batch number (1–6) are required" }, 400, origin);
    const { data: batch, error: batchError } = await admin.schema("abacus").from("competition_batches")
      .select("batch_no").eq("competition_id", competitionId).eq("batch_no", Number(batchNo)).maybeSingle();
    if (batchError || !batch) return reply({ error: "The selected competition batch is not configured" }, 422, origin);
    const { data: registration, error: registrationError } = await admin.schema("abacus").from("registrations")
      .select("id,competition_id,eligibility_status,batch_no").eq("id", registrationId).maybeSingle();
    if (registrationError || !registration || registration.competition_id !== competitionId)
      return reply({ error: "Approved competition registration not found" }, 404, origin);
    if (registration.eligibility_status !== "approved")
      return reply({ error: "Batch can be assigned only after eligibility approval" }, 409, origin);
    const { data, error } = await admin.schema("abacus").from("registrations")
      .update({ batch_no: Number(batchNo), updated_at: new Date().toISOString() })
      .eq("id", registrationId).select("id,student_display_name,batch_no").single();
    if (error || !data) return reply({ error: "Batch assignment failed: " + (error?.message ?? "No registration was updated") }, 422, origin);
    await admin.schema("abacus").from("audit_events").insert({
      actor_user_id: user.id, actor_kind: "staff", action: "registration_batch_assigned",
      entity_type: "registration", entity_id: registrationId,
      metadata: { batch_no: Number(batchNo), previous_batch_no: registration.batch_no }
    });
    return reply({ ok: true, result: data, message: "Competition batch assigned successfully." }, 200, origin);
  }

  if (action === "list_identity_documents") {
    if (!["super_admin","competition_admin"].includes(role)) return reply({ error: "Only Super Admin or Competition Admin can view identity documents." }, 403, origin);
    const { data, error } = await admin.schema("abacus").from("registration_identity_documents")
      .select("registration_id,guardian_user_id,document_kind,object_path,mime_type,file_size_bytes,status,submitted_at,review_note,registrations!inner(student_display_name,public_registration_id,date_of_birth)")
      .order("submitted_at", { ascending: true }).limit(100);
    if (error) return reply({ error: "Unable to load identity verification queue." }, 500, origin);
    const result = [];
    for (const row of data ?? []) {
      const signed = await admin.storage.from("abacus-guardian-verification").createSignedUrl(row.object_path, 120);
      result.push({ registration_id: row.registration_id, document_kind: row.document_kind, mime_type: row.mime_type,
        file_size_bytes: row.file_size_bytes, status: row.status, submitted_at: row.submitted_at,
        review_note: row.review_note, registration: row.registrations,
        signed_url: signed.error ? null : signed.data.signedUrl });
    }
    return reply({ ok: true, result }, 200, origin);
  }
  if (action === "review_identity_document") {
    if (!["super_admin","competition_admin"].includes(role)) return reply({ error: "Only Super Admin or Competition Admin can verify identity documents." }, 403, origin);
    const id = body.registration_id, decision = body.decision;
    const note = typeof body.note === "string" ? body.note.trim().slice(0,1000) : null;
    if (!isUuid(id) || !["verified","rejected"].includes(String(decision))) return reply({ error: "Invalid identity document review." }, 400, origin);
    const { data: current, error: currentError } = await admin.schema("abacus").from("registration_identity_documents")
      .select("registration_id,status,guardian_user_id").eq("registration_id", id).maybeSingle();
    if (currentError || !current) return reply({ error: "Identity document not found." }, 404, origin);
    if (current.status !== "pending") return reply({ error: "This document has already been reviewed. Refresh the queue." }, 409, origin);
    const { data, error } = await admin.schema("abacus").from("registration_identity_documents").update({
      status: decision, reviewed_by: user.id, reviewed_at: new Date().toISOString(), review_note: note
    }).eq("registration_id", id).eq("status", "pending").select("registration_id,status").maybeSingle();
    if (error || !data) return reply({ error: "Could not save identity review. Refresh and try again." }, 409, origin);
    const { error: auditError } = await admin.schema("abacus").from("audit_events").insert({
      actor_user_id: user.id, actor_kind: "staff", action: "identity_document_" + decision,
      entity_type: "registration", entity_id: id, metadata: { document_kind: "guardian_identity_proof", note }
    });
    if (auditError) return reply({ error: "Review saved but audit logging failed. Contact Super Admin." }, 500, origin);
    return reply({ ok: true, result: data }, 200, origin);
  }
  if (action === "list_eligibility_candidates") {
    if (!["super_admin", "competition_admin", "reviewer"].includes(role)) return reply({ error: "Registration review permission required" }, 403, origin);
    const { data, error } = await admin.schema("abacus").from("registrations")
      .select("id,student_display_name,public_registration_id,date_of_birth,eligibility_status,registration_status,batch_no,registration_payments!inner(status,payment_stage)")
      .eq("competition_id", "0e9bd1aa-9380-41e7-81fb-94b094448a72")
      .eq("registration_payments.status", "verified")
      .eq("registration_payments.payment_stage", "prebooking")
      .neq("eligibility_status", "approved")
      .order("created_at", { ascending: true }).limit(500);
    if (error) return reply({ error: "Unable to load verified-payment eligibility candidates: " + error.message }, 500, origin);
    return reply({ ok: true, result: data ?? [] }, 200, origin);
  }

  if (action === "review_registration") {
    if (!["super_admin", "competition_admin", "reviewer"].includes(role)) return reply({ error: "Registration review permission required" }, 403, origin);
    const id = body.registration_id, decision = body.decision, note = body.note;
    if (typeof id !== "string" || !["approved", "rejected", "needs_information"].includes(String(decision)) || (note !== undefined && typeof note !== "string")) return reply({ error: "Invalid eligibility review payload" }, 400, origin);
    const { data, error } = await admin.schema("abacus").rpc("admin_review_registration", { p_registration_id: id, p_actor_user_id: user.id, p_decision: decision, p_note: typeof note === "string" ? note.slice(0, 1000) : null });
    if (error) return reply({ error: error.message }, 422, origin);
    return reply({ ok: true, result: data }, 200, origin);
  }
  if (action === "list_audit_events") {
    if (role !== "super_admin") return reply({ error: "Super Admin access required" }, 403, origin);
    const requestedLimit = Number(body.limit);
    const limit = Number.isSafeInteger(requestedLimit) ? Math.max(1, Math.min(requestedLimit, 100)) : 50;
    const { data, error } = await admin.schema("abacus").from("audit_events")
      .select("id,actor_user_id,actor_kind,action,entity_type,entity_id,created_at")
      .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(limit);
    if (error) return reply({ error: "Unable to load admin activity log" }, 500, origin);
    return reply({ ok: true, result: data ?? [] }, 200, origin);
  }

  return reply({ error: "Unsupported action" }, 400, origin);
});