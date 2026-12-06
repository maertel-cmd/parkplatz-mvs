import type { Metadata } from "next";
import Link from "next/link";
import AdminLogin from "@/app/components/AdminLogin";
import { describeWhen } from "@/app/components/BookingRow";
import {
  adminDeleteAction,
  adminLogoutAction,
  toggleBlockAction,
} from "@/app/actions";
import { isAdmin } from "@/lib/auth";
import { fetchAllBookings, fetchSettings } from "@/lib/bookings";
import { RESOURCES, getResource } from "@/lib/resources";
import type { Booking } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin" };

const hoursOf = (b: Booking) =>
  (new Date(b.end_at).getTime() - new Date(b.start_at).getTime()) / 3600000;

const fmtHours = (h: number) =>
  `${h.toLocaleString("de-CH", { maximumFractionDigits: 1 })} h`;

export default async function AdminPage() {
  if (!(await isAdmin())) {
    return (
      <main className="min-h-dvh px-4">
        <AdminLogin />
      </main>
    );
  }

  let all: Booking[] = [];
  let error: string | null = null;
  let blocked = { parkplatz: false, toitoi: false };
  try {
    const [bookings, settings] = await Promise.all([
      fetchAllBookings(),
      fetchSettings(),
    ]);
    all = bookings;
    blocked = settings.blocked;
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }

  const now = Date.now();
  const upcoming = all.filter((b) => new Date(b.end_at).getTime() > now);
  const totalHours = all.reduce((s, b) => s + hoursOf(b), 0);

  const perResource = RESOURCES.map((r) => {
    const rows = all.filter((b) => b.resource === r.id);
    return {
      r,
      count: rows.length,
      hours: rows.reduce((s, b) => s + hoursOf(b), 0),
    };
  });
  const maxHours = Math.max(1, ...perResource.map((p) => p.hours));

  const users = new Map<string, { name: string; count: number; hours: number }>();
  for (const b of all) {
    const key = b.name.trim().toLowerCase();
    const u = users.get(key) ?? { name: b.name, count: 0, hours: 0 };
    u.count += 1;
    u.hours += hoursOf(b);
    users.set(key, u);
  }
  const topUsers = [...users.values()]
    .sort((a, b) => b.count - a.count || b.hours - a.hours)
    .slice(0, 5);
  const maxCount = Math.max(1, ...topUsers.map((u) => u.count));

  const list = upcoming.slice(0, 100);

  return (
    <main className="min-h-dvh">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-lg font-bold">Admin-Dashboard</h1>
            <Link href="/" className="text-sm text-primary hover:underline">
              ← Zur App
            </Link>
          </div>
          <form action={adminLogoutAction}>
            <button type="submit" className="btn-ghost">
              Abmelden
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-8 px-4 py-6">
        {error && (
          <div className="rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 p-4 text-sm text-red-800 dark:text-red-200">
            {error}
          </div>
        )}

        <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            ["Reservationen gesamt", String(all.length)],
            ["Kommende", String(upcoming.length)],
            ["Aktive Benutzer", String(users.size)],
            ["Gebuchte Stunden", fmtHours(totalHours)],
          ].map(([label, value]) => (
            <div key={label} className="card">
              <div className="text-sm text-muted">{label}</div>
              <div className="mt-1 text-2xl font-bold">{value}</div>
            </div>
          ))}
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <div className="card">
            <h2 className="mb-4 font-bold">Nutzung nach Ressource</h2>
            <div className="space-y-4">
              {perResource.map(({ r, count, hours }) => (
                <div key={r.id}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>
                      {r.emoji} {r.name}
                    </span>
                    <span className="text-muted">
                      {count} Reservationen · {fmtHours(hours)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-subtle2">
                    <div
                      className={`h-2 rounded-full ${r.dotColor}`}
                      style={{ width: `${(hours / maxHours) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 className="mb-4 font-bold">Top Benutzer</h2>
            {topUsers.length === 0 ? (
              <p className="text-sm text-muted">Noch keine Daten.</p>
            ) : (
              <div className="space-y-3">
                {topUsers.map((u, i) => (
                  <div key={u.name}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span>
                        {i + 1}. {u.name}
                      </span>
                      <span className="text-muted">
                        {u.count} · {fmtHours(u.hours)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-subtle2">
                      <div
                        className="h-2 rounded-full bg-foreground"
                        style={{ width: `${(u.count / maxCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="card">
          <h2 className="mb-1 font-bold">Ressourcen sperren</h2>
          <p className="mb-4 text-sm text-muted">
            Gesperrte Ressourcen können nicht neu reserviert werden (z. B. bei
            Wartung oder Reinigung).
          </p>
          <div className="flex flex-wrap gap-3">
            {RESOURCES.map((r) => (
              <form key={r.id} action={toggleBlockAction}>
                <input type="hidden" name="resource" value={r.id} />
                <button type="submit" className="btn-ghost">
                  {r.emoji} {r.name}:{" "}
                  {blocked[r.id] ? "gesperrt → freigeben" : "offen → sperren"}
                </button>
              </form>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-3 font-bold">
            Kommende Reservationen ({upcoming.length})
          </h2>
          {list.length === 0 ? (
            <p className="card text-sm text-muted">Keine Reservationen.</p>
          ) : (
            <ul className="space-y-3">
              {list.map((b) => {
                const r = getResource(b.resource);
                return (
                  <li
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold">
                        {r.emoji} {r.name}
                        {b.series_id && (
                          <span className="ml-2 rounded-full bg-subtle2 px-2 py-0.5 text-xs font-normal text-muted">
                            🔁 Serie
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-muted">{describeWhen(b)}</div>
                      <div className="text-sm">👤 {b.name}</div>
                    </div>
                    <div className="flex gap-2">
                      <form action={adminDeleteAction}>
                        <input type="hidden" name="id" value={b.id} />
                        <button type="submit" className="btn-ghost text-red-700 dark:text-red-300">
                          Löschen
                        </button>
                      </form>
                      {b.series_id && (
                        <form action={adminDeleteAction}>
                          <input type="hidden" name="id" value={b.id} />
                          <input type="hidden" name="series" value="1" />
                          <button
                            type="submit"
                            className="btn-ghost text-red-700 dark:text-red-300"
                          >
                            Serie ab hier
                          </button>
                        </form>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
