import { createClient } from "@supabase/supabase-js";

// Public browser configuration for the dedicated VATTAMS Abacus project.
// Publishable keys are designed for client-side use; never place a secret key here.
const url = (import.meta.env.VITE_ABACUS_SUPABASE_URL as string | undefined)?.trim()
  || "https://barghfaltgyopknnxmsv.supabase.co";
const publishableKey = (import.meta.env.VITE_ABACUS_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim()
  || "sb_publishable_XJ-psGSE_6M9LYCxmeMg0g_hIKp_0Jk";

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
