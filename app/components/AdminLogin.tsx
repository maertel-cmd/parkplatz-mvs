"use client";

import { useActionState, useState } from "react";
import { adminLoginAction } from "@/app/actions";
import { initialState } from "@/lib/types";
import SubmitButton from "./SubmitButton";

export default function AdminLogin() {
  const [state, formAction] = useActionState(adminLoginAction, initialState);
  const [capsOn, setCapsOn] = useState(false);

  return (
    <form action={formAction} className="card mx-auto mt-16 max-w-sm space-y-4">
      <h1 className="text-xl font-bold">Admin-Bereich</h1>
      <div>
        <label className="label" htmlFor="password">
          Passwort
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="field"
          onKeyDown={(e) => setCapsOn(e.getModifierState("CapsLock"))}
          onKeyUp={(e) => setCapsOn(e.getModifierState("CapsLock"))}
          onBlur={() => setCapsOn(false)}
        />
        {capsOn && (
          <p
            role="alert"
            className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
          >
            ⚠️ Die Feststelltaste (Caps Lock) ist aktiviert. Grossbuchstaben
            werden eingegeben.
          </p>
        )}
      </div>
      {state.message && (
        <p className="rounded-xl bg-red-50 dark:bg-red-950/50 px-3 py-2 text-sm text-red-700 dark:text-red-300">
          {state.message}
        </p>
      )}
      <SubmitButton>Anmelden</SubmitButton>
    </form>
  );
}
