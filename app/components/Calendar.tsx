import Link from "next/link";
import { getResource } from "@/lib/resources";
import type { Booking } from "@/lib/types";
import {
  addDays,
  daysInMonth,
  formatMonthTitle,
  shiftMonth,
  weekdayIndex,
  zurichTime,
} from "@/lib/time";
import { firstDay, lastDay } from "@/lib/bookingUtils";

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const pad = (n: number) => String(n).padStart(2, "0");

export default function Calendar({
  month,
  today,
  selected,
  bookings,
}: {
  month: string;
  today: string;
  selected: string | null;
  bookings: Booking[];
}) {
  const total = daysInMonth(month);
  const monthStart = `${month}-01`;
  const monthEnd = `${month}-${pad(total)}`;

  const byDay = new Map<string, Booking[]>();
  for (const b of bookings) {
    const f = firstDay(b);
    const l = lastDay(b);
    let d = f < monthStart ? monthStart : f;
    const end = l > monthEnd ? monthEnd : l;
    for (; d <= end; d = addDays(d, 1)) {
      const list = byDay.get(d) ?? [];
      list.push(b);
      byDay.set(d, list);
    }
  }

  const cells: (string | null)[] = [];
  for (let i = 0; i < weekdayIndex(monthStart); i++) cells.push(null);
  for (let d = 1; d <= total; d++) cells.push(`${month}-${pad(d)}`);
  while (cells.length % 7 !== 0) cells.push(null);

  const currentMonth = today.slice(0, 7);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <Link
          href={`/?m=${shiftMonth(month, -1)}#kalender`}
          className="btn-ghost"
          aria-label="Vorheriger Monat"
        >
          ←
        </Link>
        <div className="text-center">
          <h2 className="text-lg font-bold capitalize">
            {formatMonthTitle(month)}
          </h2>
          {month !== currentMonth && (
            <Link
              href={`/?m=${currentMonth}#kalender`}
              className="text-xs font-medium text-primary hover:underline"
            >
              Zurück zu heute
            </Link>
          )}
        </div>
        <Link
          href={`/?m=${shiftMonth(month, 1)}#kalender`}
          className="btn-ghost"
          aria-label="Nächster Monat"
        >
          →
        </Link>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((date, i) => {
          if (date === null) {
            return <div key={`e${i}`} className="min-h-14 sm:min-h-24" />;
          }
          const list = byDay.get(date) ?? [];
          const isToday = date === today;
          const isSelected = date === selected;
          return (
            <Link
              key={date}
              href={`/?m=${month}&d=${date}#tag`}
              scroll
              className={`flex min-h-14 flex-col rounded-xl border p-1 transition hover:border-foreground sm:min-h-24 sm:p-1.5 ${
                isSelected
                  ? "border-foreground bg-slate-50 ring-1 ring-foreground"
                  : "border-border bg-white"
              }`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                  isToday ? "bg-primary text-white" : ""
                }`}
              >
                {Number(date.slice(8))}
              </span>

              {/* Mobil: Punkte */}
              <span className="mt-1 flex flex-wrap gap-0.5 sm:hidden">
                {list.slice(0, 4).map((b) => (
                  <span
                    key={b.id}
                    className={`h-1.5 w-1.5 rounded-full ${getResource(b.resource).dotColor}`}
                  />
                ))}
              </span>

              {/* Ab Tablet: Chips */}
              <span className="mt-1 hidden flex-col gap-0.5 sm:flex">
                {list.slice(0, 2).map((b) => {
                  const r = getResource(b.resource);
                  return (
                    <span
                      key={b.id}
                      className={`truncate rounded-md border px-1 py-0.5 text-[11px] leading-tight ${r.chip}`}
                    >
                      {r.emoji} {b.name}
                      {firstDay(b) === date && (
                        <span className="opacity-70">
                          {" "}
                          {zurichTime(b.start_at)}
                        </span>
                      )}
                    </span>
                  );
                })}
                {list.length > 2 && (
                  <span className="text-[11px] text-muted">
                    +{list.length - 2} weitere
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-primary" /> Parkplatz
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-teal-500" /> Toi‑Toi Premium
        </span>
      </div>
    </div>
  );
}
