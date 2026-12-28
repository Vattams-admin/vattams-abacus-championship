import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowedOrigins = (Deno.env.get("ABACUS_ALLOWED_ORIGINS") ?? "https://abacus.vattams.net").split(",").map(v => v.trim()).filter(Boolean);
const allowed = (origin: string) => {
  try {
    const u = new URL(origin);
    return u.protocol === "https:" && (allowedOrigins.includes(origin) || u.hostname === "vattams.net" || u.hostname.endsWith(".vattams.net") || u.hostname.endsWith(".pages.dev"));
  } catch { return false; }
};
const headers = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
});
const reply = (body: unknown, status: number, origin: string) => new Response(JSON.stringify(body), { status, headers: { ...headers(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });
const bucket = "abacus-learning-videos";
const maxBytes = 524288000;

Deno.serve(async req => {
  const origin = req.headers.get("origin") ?? "";
  if (req.method === "OPTIONS") return allowed(origin) ? new Response("ok", { headers: headers(origin) }) : new Response("Origin not allowed", { status: 403 });
  if (req.method !== "POST" || !allowed(origin)) return reply({ error: "Origin or method not allowed" }, 403, allowedOrigins[0] ?? "null");

  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return reply({ error: "Server configuration unavailable" }, 500, origin);
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return reply({ error: "Sign in required" }, 401, origin);
  const userClient = createClient(url, anon, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData, error: authError } = await userClient.auth.getUser();
  const user = userData.user;
  if (authError || !user || !user.email_confirmed_at) return reply({ error: "Valid signed-in account required" }, 401, origin);
  const { data: account } = await admin.schema("abacus").from("login_accounts").select("account_type,is_active").eq("user_id", user.id).maybeSingle();
  if (!account?.is_active) return reply({ error: "Active account required" }, 403, origin);
  const { data: role, error: roleError } = await admin.rpc("abacus_get_active_staff_role", { p_user_id: user.id });
  if (roleError) return reply({ error: "Unable to verify staff role" }, 500, origin);
  const isAdmin = role === "super_admin" || role === "competition_admin";
  const isParticipant = ["participant", "student"].includes(account.account_type);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ error: "Invalid JSON" }, 400, origin); }
  const action = body.action;

  if (action === "list_videos") {
    if (!isAdmin && !isParticipant) return reply({ error: "Participant access required" }, 403, origin);
    let query = admin.schema("abacus").from("practice_videos").select("id,title,description,object_path,mime_type,file_size_bytes,is_published,created_at").order("created_at", { ascending: false }).limit(250);
    if (!isAdmin) query = query.eq("is_published", true);
    const { data, error } = await query;
    if (error) return reply({ error: "Unable to load practice videos" }, 500, origin);
    const videos = await Promise.all((data ?? []).map(async item => {
      const { data: signed, error: signError } = await admin.storage.from(bucket).createSignedUrl(item.object_path, 3600);
      return signError || !signed ? null : { ...item, signed_url: signed.signedUrl };
    }));
    return reply({ ok: true, result: videos.filter(Boolean) }, 200, origin);
  }

  if (!isAdmin) return reply({ error: "Only Super Admin and Competition Admin can manage learning videos" }, 403, origin);

  if (action === "register_video") {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const path = typeof body.object_path === "string" ? body.object_path : "";
    const mime = typeof body.mime_type === "string" ? body.mime_type : "";
    const size = Number(body.file_size_bytes);
    if (title.length < 2 || title.length > 160 || description.length > 2000 || size < 1 || size > maxBytes ||
        !["video/mp4", "video/webm", "video/quicktime"].includes(mime) ||
        !new RegExp("^learning-videos/" + user.id + "/[a-f0-9-]+\\.(mp4|webm|mov)$", "i").test(path)) {
      return reply({ error: "Invalid video details, file type, size or storage path" }, 400, origin);
    }
    const { data: signed, error: fileError } = await admin.storage.from(bucket).createSignedUrl(path, 60);
    if (fileError || !signed) return reply({ error: "Uploaded video file could not be verified in private storage" }, 422, origin);
    const { data, error } = await admin.schema("abacus").from("practice_videos").insert({
      title, description, object_path: path, mime_type: mime, file_size_bytes: size, uploaded_by: user.id, is_published: false
    }).select("id,title,is_published,created_at").single();
    if (error || !data) return reply({ error: "Video metadata could not be saved" }, 500, origin);
    return reply({ ok: true, result: data, message: "Video uploaded. Publish it when ready for students." }, 200, origin);
  }

  if (action === "set_video_published") {
    const id = typeof body.video_id === "string" ? body.video_id : "";
    const published = body.is_published === true;
    if (!id) return reply({ error: "Video ID required" }, 400, origin);
    const { data, error } = await admin.schema("abacus").from("practice_videos").update({ is_published: published, updated_at: new Date().toISOString() }).eq("id", id).select("id,is_published").single();
    if (error || !data) return reply({ error: "Video publishing status could not be changed" }, 500, origin);
    return reply({ ok: true, result: data }, 200, origin);
  }

  if (action === "delete_video") {
    const id = typeof body.video_id === "string" ? body.video_id : "";
    if (!id) return reply({ error: "Video ID required" }, 400, origin);
    const { data: item, error: lookupError } = await admin.schema("abacus").from("practice_videos").select("id,object_path").eq("id", id).maybeSingle();
    if (lookupError || !item) return reply({ error: "Video not found" }, 404, origin);
    const { error: removeError } = await admin.storage.from(bucket).remove([item.object_path]);
    if (removeError) return reply({ error: "Video file could not be deleted" }, 500, origin);
    const { error: deleteError } = await admin.schema("abacus").from("practice_videos").delete().eq("id", id);
    if (deleteError) return reply({ error: "Video record could not be deleted" }, 500, origin);
    return reply({ ok: true, message: "Video deleted" }, 200, origin);
  }
  return reply({ error: "Unsupported action" }, 400, origin);
});
