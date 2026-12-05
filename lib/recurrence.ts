import { addDays, addMonths } from "./time";

export type Repeat = "none" | "daily" | "weekly" | "biweekly" | "monthly";

export const REPEAT_OPTIONS: { value: Repeat; label: string }[] = [
  { value: "none", label: "Einmalig" },
  { value: "daily", label: "Täglich" },
  { value: "weekly", label: "Wöchentlich" },
  { value: "biweekly", label: "Alle 2 Wochen" },
  { value: "monthly", label: "Monatlich" },
];

export function isRepeat(v: string): v is Repeat {
  return REPEAT_OPTIONS.some((o) => o.value === v);
}

export const MAX_OCCURRENCES = 366;

/**
 * Startdaten (YYYY-MM-DD) aller Termine einer Serie, inklusive "bis"-Datum.
 * Gibt null zurück, wenn es mehr als MAX_OCCURRENCES Termine wären.
 */
export function occurrenceStartDates(
  start: string,
  repeat: Repeat,
  until: string | null
): string[] | null {
  if (repeat === "none" || !until) return [start];
  const out: string[] = [];
  for (let i = 0; ; i++) {
    const d =
      repeat === "daily"
        ? addDays(start, i)
        : repeat === "weekly"
          ? addDays(start, 7 * i)
          : repeat === "biweekly"
            ? addDays(start, 14 * i)
            : addMonths(start, i);
    if (d > until) break;
    out.push(d);
    if (out.length > MAX_OCCURRENCES) return null;
  }
  return out;
}
