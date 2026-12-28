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
