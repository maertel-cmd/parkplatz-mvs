import Image from "next/image";
import { RESOURCES } from "@/lib/resources";
import type { Booking, Settings } from "@/lib/types";
import { formatInstant, zurichDate, zurichTime } from "@/lib/time";

export default function StatusCards({
  upcoming,
  settings,
}: {
  upcoming: Booking[];
  settings: Settings;
}) {
  const now = Date.now();

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {RESOURCES.map((r) => {
        const mine = upcoming.filter((b) => b.resource === r.id);
        const current = mine.find((b) => new Date(b.start_at).getTime() <= now);
        const next = mine.find((b) => new Date(b.start_at).getTime() > now);
        const blocked = settings.blocked[r.id];

        let dot = "bg-emerald-500";
        let label: string = r.freeText;
        let detail = next
          ? `Nächste Reservation: ${formatInstant(next.start_at)} · ${next.name}`
          : "Keine kommenden Reservationen";

        if (blocked) {
          dot = "bg-slate-400";
          label = "Gesperrt";
          detail = "Momentan nicht reservierbar (Wartung).";
        } else if (current) {
          dot = "bg-primary";
          label = r.busyText;
          const sameDay = zurichDate(current.end_at) === zurichDate(new Date(now));
          detail = `${current.name} bis ${
            sameDay
              ? zurichTime(current.end_at)
              : formatInstant(current.end_at)
          }`;
        }

        return (
          <article key={r.id} className="card overflow-hidden">
            {r.image && (
              <div className="-mx-5 -mt-5 mb-4 h-48 overflow-hidden bg-slate-100">
                <Image
                  src={r.image}
                  alt={`${r.name}: gelbes Toi‑Toi Häuschen`}
                  width={900}
                  height={1636}
                  sizes="(min-width: 640px) 50vw, 100vw"
                  className="h-full w-full object-cover object-[50%_28%]"
                />
              </div>
            )}
            <div className="flex items-start justify-between">
              <span className="text-4xl" aria-hidden>
                {r.emoji}
              </span>
              <span className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">
                <span className={`h-2 w-2 rounded-full ${dot}`} />
                {label}
              </span>
            </div>
            <h3 className="mt-3 text-lg font-bold">{r.name}</h3>
            <p className="text-sm text-muted">{r.tagline}</p>
            <p className="mt-3 text-sm">{detail}</p>
          </article>
        );
      })}
    </div>
  );
}
