"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import {
  checkAdminPassword,
  checkUserPin,
  endAdminSession,
  isAdmin,
  isRateLimited,
  recordFailure,
  startAdminSession,
} from "@/lib/auth";
import { fetchBookingsInRange, fetchSettings } from "@/lib/bookings";
import { getResource, isResourceId } from "@/lib/resources";
import {
  MAX_OCCURRENCES,
  isRepeat,
  occurrenceStartDates,
} from "@/lib/recurrence";
import {
  addDays,
  dayDiff,
  formatInstant,
  isValidDate,
  isValidTime,
  zurichToUtc,
} from "@/lib/time";
import type { ActionState } from "@/lib/types";

const fail = (message: string): ActionState => ({ ok: false, message });
const success = (message: string): ActionState => ({ ok: true, message });

function text(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function normName(name: string): string {
  return name.replace(/\s+/g, " ").trim().toLowerCase();
}

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : "Unbekannter Fehler";
}

async function checkPinWithLimit(pin: string): Promise<string | null> {
  if (await isRateLimited("pin")) {
    return "Zu viele Fehlversuche. Bitte warte 15 Minuten.";
  }
  if (!checkUserPin(pin)) {
    await recordFailure("pin");
    return "Der PIN ist nicht korrekt.";
  }
  return null;
}

function refresh() {
  revalidatePath("/");
  revalidatePath("/admin");
}

// ======================================================================
// Reservation erstellen
// ======================================================================
export async function createBookingAction(
  _prev: ActionState,
  fd: FormData
): Promise<ActionState> {
  try {
    const resource = text(fd, "resource");
    if (!isResourceId(resource)) {
      return fail("Bitte wähle Parkplatz oder Toi‑Toi Premium.");
    }

    const name = text(fd, "name").replace(/\s+/g, " ");
    if (name.length < 2 || name.length > 40) {
      return fail("Bitte gib deinen Namen ein (2 bis 40 Zeichen).");
    }

    const pinError = await checkPinWithLimit(text(fd, "pin"));
    if (pinError) return fail(pinError);

    const startDate = text(fd, "startDate");
    const startTime = text(fd, "startTime");
    const endDate = text(fd, "endDate");
    const endTime = text(fd, "endTime");
    if (!isValidDate(startDate) || !isValidDate(endDate)) {
      return fail("Bitte wähle gültige Daten.");
    }
    if (!isValidTime(startTime) || !isValidTime(endTime)) {
      return fail("Bitte wähle Zeiten im 30-Minuten-Raster.");
    }

    const repeat = text(fd, "repeat") || "none";
    if (!isRepeat(repeat)) return fail("Ungültige Wiederholung.");
    let until: string | null = null;
    if (repeat !== "none") {
      until = text(fd, "until");
      if (!isValidDate(until)) {
        return fail("Bitte wähle, bis wann die Reservation wiederholt wird.");
      }
      if (until < startDate) {
        return fail("„Wiederholen bis“ liegt vor dem Startdatum.");
      }
    }

    const settings = await fetchSettings();
    if (settings.blocked[resource]) {
      return fail(
        `${getResource(resource).name} ist momentan gesperrt und kann nicht reserviert werden.`
      );
    }

    const firstStart = zurichToUtc(startDate, startTime);
    const firstEnd = zurichToUtc(endDate, endTime);
    if (firstEnd <= firstStart) {
      return fail("Das Ende muss nach dem Start liegen.");
    }
    if (firstEnd.getTime() <= Date.now()) {
      return fail("Die Reservation liegt in der Vergangenheit.");
    }

    const span = dayDiff(startDate, endDate);
    const dates = occurrenceStartDates(startDate, repeat, until);
    if (!dates) {
      return fail(`Maximal ${MAX_OCCURRENCES} Wiederholungen sind möglich.`);
    }

    const seriesId = dates.length > 1 ? crypto.randomUUID() : null;
    const rows = dates.map((d) => ({
      resource,
      name,
      start_at: zurichToUtc(d, startTime).toISOString(),
      end_at: zurichToUtc(addDays(d, span), endTime).toISOString(),
      series_id: seriesId,
    }));

    // Überschneidungen innerhalb der Serie selbst
    for (let i = 1; i < rows.length; i++) {
      if (new Date(rows[i].start_at) < new Date(rows[i - 1].end_at)) {
        return fail(
          "Die Wiederholungen überschneiden sich selbst. Wähle eine kürzere Dauer oder ein grösseres Intervall."
        );
      }
    }

    // Überschneidungen mit bestehenden Buchungen
    const existing = await fetchBookingsInRange(
      rows[0].start_at,
      rows[rows.length - 1].end_at,
      resource
    );
    const conflicts = rows
      .map((r) => ({
        row: r,
        other: existing.find(
          (b) =>
            new Date(b.start_at) < new Date(r.end_at) &&
            new Date(b.end_at) > new Date(r.start_at)
        ),
      }))
      .filter((c) => c.other);
    if (conflicts.length > 0) {
      const list = conflicts
        .slice(0, 3)
        .map(
          (c) =>
            `${formatInstant(c.row.start_at)} (belegt von ${c.other!.name})`
        )
        .join("; ");
      const more =
        conflicts.length > 3 ? ` und ${conflicts.length - 3} weitere` : "";
      return fail(`Nicht möglich, bereits belegt: ${list}${more}.`);
    }

    const { error } = await db().from("bookings").insert(rows);
    if (error) {
      if (error.code === "23P01") {
        return fail(
          "Dieser Zeitraum wurde soeben von jemand anderem reserviert. Bitte wähle eine andere Zeit."
        );
      }
      return fail(`Speichern fehlgeschlagen: ${error.message}`);
    }

    refresh();
    const r = getResource(resource);
    return success(
      `${r.emoji} ${r.name} reserviert: ${formatInstant(rows[0].start_at)} bis ${formatInstant(rows[0].end_at)}` +
        (rows.length > 1 ? ` (${rows.length} Termine)` : "")
    );
  } catch (e) {
    return fail(`Unerwarteter Fehler: ${errMsg(e)}`);
  }
}

// ======================================================================
// Eigene Reservation löschen (Name + PIN)
// ======================================================================
export async function deleteBookingAction(
  _prev: ActionState,
  fd: FormData
): Promise<ActionState> {
  try {
    const id = text(fd, "id");
    const name = text(fd, "name");
    if (!id || name.length < 2) {
      return fail("Bitte gib deinen Namen und den PIN ein.");
    }

    const pinError = await checkPinWithLimit(text(fd, "pin"));
    if (pinError) return fail(pinError);

    const { data: booking, error } = await db()
      .from("bookings")
      .select("id,name,series_id,start_at")
      .eq("id", id)
      .maybeSingle();
    if (error) return fail(`Fehler: ${error.message}`);
    if (!booking) return fail("Diese Reservation existiert nicht mehr.");

    if (normName(booking.name) !== normName(name)) {
      return fail("Der Name stimmt nicht mit der Reservation überein.");
    }

    const wholeSeries = text(fd, "series") === "on" && booking.series_id;
    const query = db().from("bookings").delete();
    const { error: delError } = wholeSeries
      ? await query
          .eq("series_id", booking.series_id)
          .gte("start_at", booking.start_at)
      : await query.eq("id", booking.id);
    if (delError) return fail(`Löschen fehlgeschlagen: ${delError.message}`);

    refresh();
    return success("Reservation gelöscht.");
  } catch (e) {
    return fail(`Unerwarteter Fehler: ${errMsg(e)}`);
  }
}

// ======================================================================
// Admin
// ======================================================================
export async function adminLoginAction(
  _prev: ActionState,
  fd: FormData
): Promise<ActionState> {
  try {
    if (await isRateLimited("admin")) {
      return fail("Zu viele Fehlversuche. Bitte warte 15 Minuten.");
    }
    if (!checkAdminPassword(text(fd, "password"))) {
      await recordFailure("admin");
      return fail("Falsches Passwort.");
    }
    await startAdminSession();
  } catch (e) {
    return fail(`Fehler: ${errMsg(e)}`);
  }
  redirect("/admin");
}

export async function adminLogoutAction(): Promise<void> {
  await endAdminSession();
  redirect("/admin");
}

export async function adminDeleteAction(fd: FormData): Promise<void> {
  if (!(await isAdmin())) redirect("/admin");
  const id = text(fd, "id");
  if (!id) return;
  const wholeSeries = text(fd, "series") === "1";

  if (wholeSeries) {
    const { data } = await db()
      .from("bookings")
      .select("series_id,start_at")
      .eq("id", id)
      .maybeSingle();
    if (data?.series_id) {
      await db()
        .from("bookings")
        .delete()
        .eq("series_id", data.series_id)
        .gte("start_at", data.start_at);
      refresh();
      return;
    }
  }
  await db().from("bookings").delete().eq("id", id);
  refresh();
}

export async function toggleBlockAction(fd: FormData): Promise<void> {
  if (!(await isAdmin())) redirect("/admin");
  const resource = text(fd, "resource");
  if (!isResourceId(resource)) return;
  const settings = await fetchSettings();
  await db()
    .from("settings")
    .upsert({
      key: `blocked_${resource}`,
      value: !settings.blocked[resource],
      updated_at: new Date().toISOString(),
    });
  refresh();
}
