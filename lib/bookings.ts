import { db } from "./supabase";
import { DEFAULT_SETTINGS, type Booking, type Settings } from "./types";
import type { ResourceId } from "./resources";

/** Buchungen, die den Zeitraum [fromIso, toIso) berühren */
export async function fetchBookingsInRange(
  fromIso: string,
  toIso: string,
  resource?: ResourceId
): Promise<Booking[]> {
  let q = db()
    .from("bookings")
    .select("*")
    .lt("start_at", toIso)
    .gt("end_at", fromIso)
    .order("start_at")
    .limit(1000);
  if (resource) q = q.eq("resource", resource);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as Booking[];
}

/** Aktuelle und kommende Buchungen (Ende liegt in der Zukunft) */
export async function fetchUpcoming(limit: number): Promise<Booking[]> {
  const { data, error } = await db()
    .from("bookings")
    .select("*")
    .gt("end_at", new Date().toISOString())
    .order("start_at")
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as Booking[];
}

/** Alle Buchungen (seitenweise geladen) für die Admin-Statistik */
export async function fetchAllBookings(): Promise<Booking[]> {
  const all: Booking[] = [];
  const pageSize = 1000;
  for (let page = 0; page < 20; page++) {
    const { data, error } = await db()
      .from("bookings")
      .select("*")
      .order("start_at")
      .range(page * pageSize, page * pageSize + pageSize - 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Booking[];
    all.push(...rows);
    if (rows.length < pageSize) break;
  }
  return all;
}

export async function fetchSettings(): Promise<Settings> {
  const { data, error } = await db().from("settings").select("key,value");
  if (error) throw new Error(error.message);
  const map = new Map<string, unknown>(
    ((data ?? []) as { key: string; value: unknown }[]).map((r) => [
      r.key,
      r.value,
    ])
  );
  const title = map.get("app_title");
  const subtitle = map.get("app_subtitle");
  return {
    appTitle: typeof title === "string" ? title : DEFAULT_SETTINGS.appTitle,
    appSubtitle:
      typeof subtitle === "string" ? subtitle : DEFAULT_SETTINGS.appSubtitle,
    blocked: {
      parkplatz: map.get("blocked_parkplatz") === true,
      toitoi: map.get("blocked_toitoi") === true,
    },
  };
}
