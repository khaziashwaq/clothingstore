"use client";

import { useActionState } from "react";
import { trackOrder } from "@/lib/storefront/account-actions";

const field = "min-h-11 w-full rounded-[var(--control-radius)] border border-rule bg-paper px-3";

export function TrackOrderForm() {
  const [state, action, pending] = useActionState(trackOrder, null);
  return (
    <form action={action} className="flex max-w-sm flex-col gap-3">
      <label className="flex flex-col gap-1">Order number<input name="number" required inputMode="numeric" className={field} /></label>
      <label className="flex flex-col gap-1">Email you ordered with<input name="email" type="email" required autoComplete="email" className={field} /></label>
      <button type="submit" disabled={pending} className="min-h-12 rounded-[var(--control-radius)] bg-ink font-bold text-paper disabled:opacity-60">
        {pending ? "Finding your order…" : "Find my order"}
      </button>
      <p role="alert" className="text-sold">{state?.message}</p>
    </form>
  );
}
