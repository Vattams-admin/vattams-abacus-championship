import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const origins = (Deno.env.get("ABACUS_ALLOWED_ORIGINS") ?? "https://abacus.vattams.net").split(",").map(v => v.trim()).filter(Boolean);
const originAllowed = (origin: string) => { try { const u = new URL(origin); return u.protocol === "https:" && (origins.includes(origin) || u.hostname === "vattams.net" || u.hostname.endsWith(".vattams.net") || u.hostname.endsWith(".pages.dev")); } catch { return false; } };
const cors = (origin: string) => ({ "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" });
const reply = (body: unknown, status: number, origin: string) => new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isIsoDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

Deno.serve(async req => {
  const origin = req.headers.get("origin") ?? "";
  if (req.method === "OPTIONS") return originAllowed(origin) ? new Response("ok", { headers: cors(origin) }) : new Response("Origin not allowed", { status: 403 });
  if (req.method !== "POST" || !originAllowed(origin)) return reply({ error: "Origin or method not allowed" }, 403, origins[0] ?? "null");
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return reply({ error: "Server configuration unavailable" }, 500, origin);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ error: "Invalid JSON" }, 400, origin); }
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const action = body.action;

  if (action === "track_visit") {
    const visitor = typeof body.visitor_key === "string" ? body.visitor_key : "";
    const session = typeof body.session_key === "string" ? body.session_key : "";
    const path = typeof body.page_path === "string" ? body.page_path : "";
    if (!uuid.test(visitor) || !uuid.test(session) || !path.startsWith("/") || path.length > 500 || path.startsWith("/admin") || path.startsWith("/exam") || path.startsWith("/guardian") || path.startsWith("/account")) return reply({ ok: true }, 200, origin);
    const referrer = typeof body.referrer_host === "string" && body.referrer_host.length <= 255 ? body.referrer_host : null;
    const { error } = await admin.schema("abacus").from("analytics_events").insert({ visitor_key: visitor, session_key: session, page_path: path, referrer_host: referrer });
    if (error) return reply({ error: "Visit could not be recorded" }, 500, origin);
    return reply({ ok: true }, 200, origin);
  }

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return reply({ error: "Sign in required" }, 401, origin);
  const userClient = createClient(url, anon, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData, error: authError } = await userClient.auth.getUser();
  const user = userData.user;
  if (authError || !user || !user.email_confirmed_at) return reply({ error: "Valid signed-in account required" }, 401, origin);
  const { data: account } = await admin.schema("abacus").from("login_accounts").select("is_active").eq("user_id", user.id).maybeSingle();
  if (!account?.is_active) return reply({ error: "Active account required" }, 403, origin);
  const { data: role, error: roleError } = await admin.rpc("abacus_get_active_staff_role", { p_user_id: user.id });
  if (roleError || !["super_admin", "competition_admin"].includes(role)) return reply({ error: "Super Admin or Competition Admin access required" }, 403, origin);

  if (action === "add_expense") {
    const category = typeof body.category === "string" ? body.category.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const amount = Number(body.amount_inr);
    const date = isIsoDate(body.expense_date) ? body.expense_date : new Date().toISOString().slice(0, 10);
    if (category.length < 2 || category.length > 80 || description.length < 2 || description.length > 500 || !Number.isFinite(amount) || amount <= 0 || amount > 100000000) return reply({ error: "Enter a valid expense category, description and amount" }, 400, origin);
    const { data, error } = await admin.schema("abacus").from("business_expenses").insert({ category, description, amount_inr: amount, expense_date: date, created_by: user.id }).select("id,category,description,amount_inr,expense_date,created_at").single();
    if (error || !data) return reply({ error: "Expense could not be saved" }, 500, origin);
    return reply({ ok: true, result: data }, 200, origin);
  }

  if (action === "get_dashboard") {
    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    const [eventsQ, expensesQ, paymentsQ, registrationsQ, leadsQ, questionsQ] = await Promise.all([
      admin.schema("abacus").from("analytics_events").select("visitor_key,session_key,page_path,created_at").gte("created_at", since).order("created_at", { ascending: false }).limit(20000),
      admin.schema("abacus").from("business_expenses").select("id,category,description,amount_inr,expense_date,created_at").order("expense_date", { ascending: false }).limit(500),
      admin.schema("abacus").from("registration_payments").select("id,registration_id,payment_stage,amount_inr,status,provider_reference,created_at,verified_at").limit(5000),
      admin.schema("abacus").from("registrations").select("id,public_registration_id,student_display_name,eligibility_status,registration_status,created_at").limit(5000),
      admin.schema("abacus").from("registration_support_leads").select("id,status,created_at").limit(5000),
      admin.schema("abacus").from("question_bank").select("id,question_code,sequence_no,question_payload,marks,review_status,age_group_id,content_version").order("sequence_no").limit(500)
    ]);
    for (const q of [eventsQ, expensesQ, paymentsQ, registrationsQ, leadsQ, questionsQ]) if (q.error) return reply({ error: "Dashboard data could not be loaded" }, 500, origin);
    const events = eventsQ.data ?? [], expenses = expensesQ.data ?? [], payments = paymentsQ.data ?? [], registrations = registrationsQ.data ?? [], leads = leadsQ.data ?? [], questions = questionsQ.data ?? [];
    const verifiedIncome = payments.filter(x => x.status === "verified").reduce((n, x) => n + Number(x.amount_inr || 0), 0);
    const refunds = payments.filter(x => x.status === "refunded").reduce((n, x) => n + Number(x.amount_inr || 0), 0);
    const expenseTotal = expenses.reduce((n, x) => n + Number(x.amount_inr || 0), 0);
    const pages = new Map<string, number>();
    for (const e of events) pages.set(e.page_path, (pages.get(e.page_path) ?? 0) + 1);
    const registrationMap = new Map(registrations.map((r: any) => [r.id, r]));
    const incomeGroups = new Map<string, any[]>();
    for (const payment of payments) {
      const key = payment.payment_stage === "prebooking" ? "Pre-booking" : payment.payment_stage === "balance" ? "Balance payment" : "Other income";
      const registration = registrationMap.get(payment.registration_id) as any;
      const rows = incomeGroups.get(key) ?? [];
      rows.push({ id: payment.id, date: payment.verified_at ?? payment.created_at, registration: registration?.public_registration_id ?? "Registration", participant: registration?.student_display_name ?? "Participant", description: key, amount_inr: Number(payment.amount_inr) || 0, status: payment.status, reference: payment.provider_reference ?? null });
      incomeGroups.set(key, rows);
    }
    const income_accounts = [...incomeGroups.entries()].map(([label, transactions]) => ({
      key: label.toLowerCase().replace(/[^a-z0-9]+/g, "-"), label,
      verified_total_inr: transactions.filter((x: any) => x.status === "verified").reduce((n: number, x: any) => n + x.amount_inr, 0),
      transaction_count: transactions.length, transactions: transactions.sort((a: any,b: any) => String(b.date).localeCompare(String(a.date)))
    }));
    const expenseGroups = new Map<string, any[]>();
    for (const expense of expenses) {
      const rows = expenseGroups.get(expense.category) ?? [];
      rows.push({ id: expense.id, date: expense.expense_date, description: expense.description, amount_inr: Number(expense.amount_inr) || 0, status: "recorded" });
      expenseGroups.set(expense.category, rows);
    }
    const expense_accounts = [...expenseGroups.entries()].map(([label, transactions]) => ({
      key: label.toLowerCase().replace(/[^a-z0-9]+/g, "-"), label,
      total_inr: transactions.reduce((n: number, x: any) => n + x.amount_inr, 0),
      transaction_count: transactions.length, transactions
    }));
    return reply({ ok: true, period_days: 30, visitors: new Set(events.map(x => x.visitor_key)).size, sessions: new Set(events.map(x => x.session_key)).size, page_views: events.length, pages: [...pages.entries()].map(([page_path, views]) => ({ page_path, views })).sort((a,b) => b.views-a.views).slice(0,12), verified_income_inr: verifiedIncome, refunded_inr: refunds, expenses_inr: expenseTotal, net_profit_loss_inr: verifiedIncome - refunds - expenseTotal, verified_payments: payments.filter(x => x.status === "verified").length, pending_payments: payments.filter(x => x.status === "pending").length, registrations: registrations.length, eligible: registrations.filter(x => x.eligibility_status === "approved").length, leads: leads.length, converted_leads: leads.filter(x => x.status === "converted").length, recent_expenses: expenses.slice(0,30), income_accounts, expense_accounts, approved_questions: questions }, 200, origin);
  }
  return reply({ error: "Unsupported action" }, 400, origin);
});