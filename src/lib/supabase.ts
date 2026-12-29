import { createClient } from "@supabase/supabase-js";

// Public browser configuration for the new VATTAMS Abacus Supabase project.
// Publishable keys are designed for client-side use; never place a secret key here.
// The previous project ref is retired and must not be used by this application.
const url = (import.meta.env.VITE_ABACUS_SUPABASE_URL as string | undefined)?.trim()
  || "https://barghfaltgyopknnxmsv.supabase.co";
const publishableKey = (import.meta.env.VITE_ABACUS_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim()
  || "";

export const supabaseConfigured = Boolean(url && publishableKey);

export const supabase = supabaseConfigured
  ? createClient(url!, publishableKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

if (supabase) {
  // Normalize every Edge Function failure once, so all screens show the
  // server's actionable JSON error instead of the generic SDK non-2xx text.
  const functionClient = supabase.functions as unknown as {
    invoke: (...args: unknown[]) => Promise<{ error: unknown | null; [key: string]: unknown }>;
  };
  const originalInvoke = functionClient.invoke.bind(supabase.functions);
  functionClient.invoke = async (...args: unknown[]) => {
    const result = await originalInvoke(...args);
    const error = result.error as { message?: string; context?: unknown } | null;
    if (!error) return result;
    let detail = typeof error.message === "string" ? error.message : "Edge Function request failed.";
    const response = error.context;
    if (response instanceof Response) {
      try {
        const payload = await response.clone().json() as {
          error?: unknown; message?: unknown; details?: unknown; hint?: unknown;
        };
        const serverMessage = [payload.error, payload.message, payload.details, payload.hint]
          .find(value => typeof value === "string" && value.trim().length > 0);
        if (typeof serverMessage === "string") detail = serverMessage;
      } catch {
        try {
          const raw = (await response.clone().text()).trim();
          if (raw && raw.length <= 500) detail = raw;
        } catch { /* Keep the SDK message if the response cannot be read. */ }
      }
      if (response.status) detail += " (HTTP " + response.status + ")";
    }
    try { Object.defineProperty(error, "message", { value: detail, configurable: true }); }
    catch { /* The original error remains available if the SDK object is immutable. */ }
    return result;
  };
}
