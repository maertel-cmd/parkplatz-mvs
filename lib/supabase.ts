import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Nur auf dem Server verwenden (nutzt den geheimen service_role Key). */
export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL oder SUPABASE_SERVICE_ROLE_KEY fehlt (Datei .env.local bzw. Vercel Environment Variables)."
    );
  }
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}
