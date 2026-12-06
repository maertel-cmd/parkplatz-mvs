// Zeit-Hilfen. Alle Eingaben der Nutzer gelten in der Zeitzone Europe/Zurich,
// gespeichert wird in der Datenbank als UTC (timestamptz).

export const TZ = "Europe/Zurich";

const pad = (n: number) => String(n).padStart(2, "0");

/** 30-Minuten-Raster: 00:00, 00:30, ... 23:30 */
export const TIME_SLOTS: string[] = Array.from({ length: 48 }, (_, i) =>
  `${pad(Math.floor(i / 2))}:${i % 2 === 0 ? "00" : "30"}`
);

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isValidDate(s: string): boolean {
  if (!DATE_RE.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function isValidTime(s: string): boolean {
  return TIME_SLOTS.includes(s);
}

function zurichParts(d: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(d);
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return {
    year: g("year"),
    month: g("month"),
    day: g("day"),
    hour: g("hour"),
    minute: g("minute"),
    second: g("second"),
  };
}

function offsetMs(ts: number): number {
  const p = zurichParts(new Date(ts));
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(ts / 1000) * 1000;
}

/** "2026-12-05" + "08:00" (Luzerner Zeit) -> Date (UTC-Zeitpunkt) */
export function zurichToUtc(date: string, time: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  let ts = guess - offsetMs(guess);
  ts = guess - offsetMs(ts);
  return new Date(ts);
}

/** Datum (YYYY-MM-DD) in Luzerner Zeit */
export function zurichDate(d: Date | string): string {
  const p = zurichParts(new Date(d));
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** Uhrzeit (HH:MM) in Luzerner Zeit */
export function zurichTime(d: Date | string): string {
  const p = zurichParts(new Date(d));
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

function utcOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

export function dayDiff(a: string, b: string): number {
  return Math.round((utcOf(b) - utcOf(a)) / 86400000);
}

/** Monate addieren; der Tag wird bei Bedarf auf das Monatsende gekürzt (31. -> 30./28.) */
export function addMonths(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = total % 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return `${ny}-${pad(nm + 1)}-${pad(Math.min(d, last))}`;
}

export function shiftMonth(month: string, n: number): string {
  return addMonths(`${month}-01`, n).slice(0, 7);
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Wochentag-Index mit Montag = 0 */
export function weekdayIndex(date: string): number {
  return (new Date(utcOf(date)).getUTCDay() + 6) % 7;
}

const atNoon = (date: string) => new Date(utcOf(date) + 12 * 3600 * 1000);

export function formatMonthTitle(month: string): string {
  return new Intl.DateTimeFormat("de-CH", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(atNoon(`${month}-01`));
}

export function formatDayLong(date: string): string {
  return new Intl.DateTimeFormat("de-CH", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(atNoon(date));
}

export function formatDateShort(date: string): string {
  return new Intl.DateTimeFormat("de-CH", {
    timeZone: "UTC",
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  }).format(atNoon(date));
}

/** "Mi., 09.12. 08:00" */
export function formatInstant(d: Date | string): string {
  return `${formatDateShort(zurichDate(d))} ${zurichTime(d)}`;
}
