import { getResource } from "@/lib/resources";
import { formatDateShort, zurichDate, zurichTime } from "@/lib/time";
import type { Booking } from "@/lib/types";
import DeleteBooking from "./DeleteBooking";

export function describeWhen(b: Booking): string {
  const sd = zurichDate(b.start_at);
  const ed = zurichDate(b.end_at);
  const st = zurichTime(b.start_at);
  const et = zurichTime(b.end_at);
  return sd === ed
    ? `${formatDateShort(sd)} · ${st}–${et}`
    : `${formatDateShort(sd)} ${st} → ${formatDateShort(ed)} ${et}`;
}

export default function BookingRow({
  booking,
  canDelete = true,
}: {
  booking: Booking;
  canDelete?: boolean;
}) {
  const r = getResource(booking.resource);
  return (
    <li className="rounded-2xl border border-border bg-white p-3">
      <div className="flex items-start gap-3">
        <span className="text-2xl" aria-hidden>
          {r.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{r.name}</span>
            {booking.series_id && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-muted">
                🔁 Serie
              </span>
            )}
          </div>
          <div className="text-sm text-muted">{describeWhen(booking)}</div>
          <div className="text-sm">👤 {booking.name}</div>
        </div>
      </div>
      {canDelete && (
        <DeleteBooking id={booking.id} hasSeries={!!booking.series_id} />
      )}
    </li>
  );
}
