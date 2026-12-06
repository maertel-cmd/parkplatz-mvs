"use client";

import { useActionState, useEffect, useState } from "react";
import { createBookingAction } from "@/app/actions";
import { RESOURCES, type ResourceId } from "@/lib/resources";
import { REPEAT_OPTIONS } from "@/lib/recurrence";
import { TIME_SLOTS, addDays } from "@/lib/time";
import { initialState } from "@/lib/types";
import SubmitButton from "./SubmitButton";

export default function BookingForm({
  today,
  defaultDate,
  blocked,
}: {
  today: string;
  defaultDate: string;
  blocked: Record<ResourceId, boolean>;
}) {
  const [state, formAction] = useActionState(createBookingAction, initialState);

  const [resource, setResource] = useState<ResourceId>(
    blocked.parkplatz && !blocked.toitoi ? "toitoi" : "parkplatz"
  );
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [startDate, setStartDate] = useState(defaultDate);
  const [startTime, setStartTime] = useState("08:00");
  const [endDate, setEndDate] = useState(defaultDate);
  const [endTime, setEndTime] = useState("17:00");
  const [repeat, setRepeat] = useState("none");
  const [until, setUntil] = useState(addDays(defaultDate, 28));

  useEffect(() => {
    setStartDate(defaultDate);
    setEndDate(defaultDate);
    setUntil(addDays(defaultDate, 28));
  }, [defaultDate]);

  function onStartDate(v: string) {
    setStartDate(v);
    if (!v) return;
    if (!endDate || endDate < v) setEndDate(v);
    if (until < v) setUntil(addDays(v, 28));
  }

  return (
    <form action={formAction} className="space-y-4">
      <fieldset>
        <legend className="label">Was möchtest du reservieren?</legend>
        <div className="grid grid-cols-2 gap-3">
          {RESOURCES.map((r) => {
            const isBlocked = blocked[r.id];
            return (
              <label
                key={r.id}
                className={`relative cursor-pointer rounded-2xl border-2 p-3 text-center transition ${
                  resource === r.id
                    ? "border-foreground bg-subtle"
                    : "border-border hover:border-muted"
                } ${isBlocked ? "cursor-not-allowed opacity-50" : ""}`}
              >
                <input
                  type="radio"
                  name="resource"
                  value={r.id}
                  checked={resource === r.id}
                  disabled={isBlocked}
                  onChange={() => setResource(r.id)}
                  className="sr-only"
                />
                <div className="text-3xl">{r.emoji}</div>
                <div className="mt-1 text-sm font-semibold">{r.name}</div>
                {isBlocked && (
                  <div className="text-xs text-muted">Gesperrt</div>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="startDate">
            Von (Datum)
          </label>
          <input
            id="startDate"
            name="startDate"
            type="date"
            required
            min={today}
            value={startDate}
            onChange={(e) => onStartDate(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label className="label" htmlFor="startTime">
            Von (Zeit)
          </label>
          <select
            id="startTime"
            name="startTime"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="field"
          >
            {TIME_SLOTS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="endDate">
            Bis (Datum)
          </label>
          <input
            id="endDate"
            name="endDate"
            type="date"
            required
            min={startDate || today}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label className="label" htmlFor="endTime">
            Bis (Zeit)
          </label>
          <select
            id="endTime"
            name="endTime"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="field"
          >
            {TIME_SLOTS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="repeat">
            Wiederholen
          </label>
          <select
            id="repeat"
            name="repeat"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
            className="field"
          >
            {REPEAT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        {repeat !== "none" && (
          <div>
            <label className="label" htmlFor="until">
              Wiederholen bis
            </label>
            <input
              id="until"
              name="until"
              type="date"
              required
              min={startDate || today}
              value={until}
              onChange={(e) => setUntil(e.target.value)}
              className="field"
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="name">
            Dein Name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            minLength={2}
            maxLength={40}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label className="label" htmlFor="pin">
            PIN
          </label>
          <input
            id="pin"
            name="pin"
            type="password"
            inputMode="numeric"
            required
            autoComplete="off"
            placeholder="••••••"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            className="field"
          />
        </div>
      </div>

      {state.message && (
        <p
          role="status"
          aria-live="polite"
          className={`rounded-xl px-3 py-2 text-sm ${
            state.ok
              ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200"
              : "bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300"
          }`}
        >
          {state.ok ? "✅ " : "⚠️ "}
          {state.message}
        </p>
      )}

      <SubmitButton>Jetzt reservieren</SubmitButton>
    </form>
  );
}
