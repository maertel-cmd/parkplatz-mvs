import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { db } from "./supabase";

const ADMIN_COOKIE = "mvs_admin";
const ADMIN_SESSION_HOURS = 8;

function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function checkUserPin(pin: string): boolean {
  const expected = process.env.USER_PIN;
  return !!expected && safeEqual(pin, expected);
}

export function checkAdminPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  return !!expected && safeEqual(password, expected);
}

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) {
    throw new Error("SESSION_SECRET fehlt oder ist zu kurz (mind. 16 Zeichen).");
  }
  return s;
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("hex");
}

export async function startAdminSession(): Promise<void> {
  const expires = String(Date.now() + ADMIN_SESSION_HOURS * 3600 * 1000);
  (await cookies()).set(ADMIN_COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_SESSION_HOURS * 3600,
  });
}

export async function endAdminSession(): Promise<void> {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  try {
    const raw = (await cookies()).get(ADMIN_COOKIE)?.value;
    if (!raw) return false;
    const [expires, sig] = raw.split(".");
    if (!expires || !sig) return false;
    if (!safeEqual(sig, sign(expires))) return false;
    return Number(expires) > Date.now();
  } catch {
    return false;
  }
}

// ---------- Schutz gegen Raten von PIN / Passwort ----------

async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || "unknown";
}

const WINDOW_MINUTES = 15;
const MAX_FAILURES = { pin: 10, admin: 5 } as const;

export async function isRateLimited(scope: "pin" | "admin"): Promise<boolean> {
  const ip = await clientIp();
  const since = new Date(Date.now() - WINDOW_MINUTES * 60000).toISOString();
  const { count } = await db()
    .from("pin_attempts")
    .select("id", { count: "exact", head: true })
    .eq("ip", ip)
    .eq("scope", scope)
    .gte("created_at", since);
  return (count ?? 0) >= MAX_FAILURES[scope];
}

export async function recordFailure(scope: "pin" | "admin"): Promise<void> {
  const ip = await clientIp();
  await db().from("pin_attempts").insert({ ip, scope });
  // alte Einträge aufräumen
  const old = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  await db().from("pin_attempts").delete().lt("created_at", old);
}
