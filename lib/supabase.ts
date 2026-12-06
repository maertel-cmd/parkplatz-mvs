import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/**
 * Bereinigt die eingetragene URL. Akzeptiert auch versehentlich kopierte Formen:
 *  - https://abc.supabase.co/rest/v1/   -> https://abc.supabase.co
 *  - https://abc.supabase.co/           -> https://abc.supabase.co
 *  - https://supabase.com/dashboard/project/abc/... -> https://abc.supabase.co
 *  - abc.supabase.co (ohne https)       -> https://abc.supabase.co
 */
function normalizeSupabaseUrl(raw: string): string {
  let value = raw.trim().replace(/^["']|["']$/g, "");
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;

  let u: URL;
  try {
    u = new URL(value);
  } catch {
    throw new Error(
      "SUPABASE_URL ist keine gültige Adresse. Erwartet: https://DEIN-PROJEKT.supabase.co"
    );
  }

  const dash = u.pathname.match(/^\/dashboard\/project\/([a-z0-9]+)/i);
  if (u.hostname.endsWith("supabase.com") && dash) {
    return `https://${dash[1]}.supabase.co`;
  }
  return u.origin;
}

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
  client = createClient(normalizeSupabaseUrl(url), key.trim(), {
    auth: { persistSession: false },
  });
  return client;
}
