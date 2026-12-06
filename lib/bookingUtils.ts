import type { Booking } from "./types";
import { zurichDate } from "./time";

/** Erster Kalendertag (Luzerner Zeit), an dem die Buchung läuft */
export function firstDay(b: Booking): string {
  return zurichDate(b.start_at);
}

/** Letzter Kalendertag (Luzerner Zeit); Ende exakt um 00:00 zählt noch zum Vortag */
export function lastDay(b: Booking): string {
  return zurichDate(new Date(new Date(b.end_at).getTime() - 1));
}

export function overlapsDay(b: Booking, day: string): boolean {
  return firstDay(b) <= day && lastDay(b) >= day;
}
