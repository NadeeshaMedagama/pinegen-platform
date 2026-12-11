/**
 * Server-only Supabase client for CMS operations.
 * Uses the service-role key - never import from client components.
 *
 * Required env vars:
 *   SUPABASE_URL              – project URL (https://<ref>.supabase.co)
 *   SUPABASE_SERVICE_ROLE_KEY – service role secret key (never expose to browser)
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | undefined;

export function getSupabaseCmsClient(): SupabaseClient {
  if (client) return client;

  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !key) {
    throw new Error(
      "Supabase CMS client is not configured. " +
        "Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.",
    );
  }

  client = createClient(url, key, {
    auth: {
      // Disable session management - server-side service role client only.
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return client;
}

/** True when Supabase CMS credentials are present in the environment. */
export function isSupabaseCmsConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() &&
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );
}
