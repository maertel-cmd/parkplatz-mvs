"use client";

import { useActionState } from "react";
import { deleteBookingAction } from "@/app/actions";
import { initialState } from "@/lib/types";
import SubmitButton from "./SubmitButton";

export default function DeleteBooking({
  id,
  hasSeries,
}: {
  id: string;
  hasSeries: boolean;
}) {
  const [state, formAction] = useActionState(deleteBookingAction, initialState);

  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-sm font-medium text-primary hover:underline">
        Löschen
      </summary>
      <form
        action={formAction}
        className="mt-2 space-y-2 rounded-xl bg-slate-50 p-3"
      >
        <input type="hidden" name="id" value={id} />
        <div className="grid grid-cols-2 gap-2">
          <input
            name="name"
            type="text"
            required
            placeholder="Dein Name"
            autoComplete="name"
            className="field"
            aria-label="Name"
          />
          <input
            name="pin"
            type="password"
            inputMode="numeric"
            required
            placeholder="PIN"
            autoComplete="off"
            className="field"
            aria-label="PIN"
          />
        </div>
        {hasSeries && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="series" />
            Diese und alle folgenden Wiederholungen löschen
          </label>
        )}
        {state.message && (
          <p
            className={`text-sm ${state.ok ? "text-emerald-700" : "text-red-700"}`}
          >
            {state.message}
          </p>
        )}
        <SubmitButton className="btn-ghost w-full">
          Reservation löschen
        </SubmitButton>
      </form>
    </details>
  );
}
