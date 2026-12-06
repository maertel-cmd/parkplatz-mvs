import Calendar from "./components/Calendar";
import BookingForm from "./components/BookingForm";
import BookingRow from "./components/BookingRow";
import StatusCards from "./components/StatusCards";
import { fetchBookingsInRange, fetchSettings, fetchUpcoming } from "@/lib/bookings";
import { overlapsDay } from "@/lib/bookingUtils";
import {
  MONTH_RE,
  addMonths,
  formatDayLong,
  isValidDate,
  zurichDate,
  zurichToUtc,
} from "@/lib/time";
import { DEFAULT_SETTINGS, type Booking, type Settings } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ m?: string; d?: string }> };

export default async function Home({ searchParams }: Props) {
  const sp = await searchParams;
  const today = zurichDate(new Date());

  const validD = sp.d && isValidDate(sp.d) ? sp.d : null;
  const month =
    sp.m && MONTH_RE.test(sp.m)
      ? sp.m
      : validD
        ? validD.slice(0, 7)
        : today.slice(0, 7);
  const selected =
    validD && validD.startsWith(month)
      ? validD
      : today.startsWith(month)
        ? today
        : null;

  let error: string | null = null;
  let monthBookings: Booking[] = [];
  let upcoming: Booking[] = [];
  let settings: Settings = DEFAULT_SETTINGS;

  try {
    const from = zurichToUtc(`${month}-01`, "00:00").toISOString();
    const to = zurichToUtc(addMonths(`${month}-01`, 1), "00:00").toISOString();
    [monthBookings, upcoming, settings] = await Promise.all([
      fetchBookingsInRange(from, to),
      fetchUpcoming(100),
      fetchSettings(),
    ]);
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }

  const dayBookings = selected
    ? monthBookings.filter((b) => overlapsDay(b, selected))
    : [];
  const nextUp = upcoming.slice(0, 8);
  const formDate = selected && selected >= today ? selected : today;

  return (
    <main className="min-h-dvh">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-lg font-bold text-white">
              P
            </div>
            <div className="min-w-0 leading-tight">
              <h1 className="text-base font-bold sm:text-lg">
                {DEFAULT_SETTINGS.appTitle}
              </h1>
              <p className="text-xs text-muted sm:text-sm">
                {DEFAULT_SETTINGS.appSubtitle}
              </p>
            </div>
          </div>
          <a
            href="#reservieren"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary py-1.5 pl-2.5 pr-3.5 text-white shadow-sm transition hover:bg-primary-dark lg:hidden"
          >
            <span className="text-2xl font-light leading-none" aria-hidden>
              +
            </span>
            <span className="text-xs font-semibold">Reservieren</span>
          </a>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-6">
        {error && (
          <div className="rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 p-4 text-sm text-red-800 dark:text-red-200">
            <strong>Die Datenbank ist nicht erreichbar.</strong>
            <br />
            {error}
          </div>
        )}

        <section aria-label="Status">
          <StatusCards upcoming={upcoming} settings={settings} />
        </section>

        <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
          <div className="space-y-8">
            <section id="kalender" className="card scroll-mt-4">
              <Calendar
                month={month}
                today={today}
                selected={selected}
                bookings={monthBookings}
              />
            </section>

            <section id="tag" className="scroll-mt-4">
              <h2 className="mb-3 text-lg font-bold">
                {selected ? formatDayLong(selected) : "Tag auswählen"}
              </h2>
              {!selected ? (
                <p className="text-sm text-muted">
                  Tippe im Kalender auf einen Tag, um die Reservationen zu sehen.
                </p>
              ) : dayBookings.length === 0 ? (
                <p className="card text-sm text-muted">
                  Keine Reservationen an diesem Tag. Alles frei! 🎉
                </p>
              ) : (
                <ul className="space-y-3">
                  {dayBookings.map((b) => (
                    <BookingRow key={b.id} booking={b} />
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h2 className="mb-3 text-lg font-bold">Als Nächstes</h2>
              {nextUp.length === 0 ? (
                <p className="card text-sm text-muted">
                  Noch keine kommenden Reservationen.
                </p>
              ) : (
                <ul className="space-y-3">
                  {nextUp.map((b) => (
                    <BookingRow key={b.id} booking={b} />
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside id="reservieren" className="scroll-mt-4">
            <div className="card lg:sticky lg:top-6">
              <h2 className="mb-4 text-xl font-bold">Neue Reservation</h2>
              <BookingForm
                today={today}
                defaultDate={formDate}
                blocked={settings.blocked}
              />
            </div>
          </aside>
        </div>

        <footer className="pb-8 text-center text-xs text-muted">
          Parkplatz M‑VS · alle Zeiten in Luzerner Zeit
        </footer>
      </div>
    </main>
  );
}
