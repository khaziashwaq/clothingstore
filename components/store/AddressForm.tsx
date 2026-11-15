"use client";

import { useActionState } from "react";
import { saveAddress } from "@/lib/storefront/account-actions";

const field = "min-h-11 w-full rounded-[var(--control-radius)] border border-rule bg-paper px-3";

export function AddressForm() {
  const [state, action, pending] = useActionState(saveAddress, null);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <label className="flex flex-col gap-1">Full name<input name="name" required autoComplete="name" className={field} /></label>
      <label className="flex flex-col gap-1">Mobile number<input name="phone" required inputMode="numeric" maxLength={10} autoComplete="tel-national" className={field} /></label>
      <label className="flex flex-col gap-1 sm:col-span-2">House, building, street<input name="line1" required autoComplete="address-line1" className={field} /></label>
      <label className="flex flex-col gap-1 sm:col-span-2">Area, landmark (optional)<input name="line2" autoComplete="address-line2" className={field} /></label>
      <label className="flex flex-col gap-1">City<input name="city" required autoComplete="address-level2" className={field} /></label>
      <label className="flex flex-col gap-1">State<input name="state" required autoComplete="address-level1" className={field} /></label>
      <label className="flex flex-col gap-1">PIN code<input name="postalCode" required inputMode="numeric" maxLength={6} autoComplete="postal-code" className={field} /></label>
      <div className="flex items-end">
        <button type="submit" disabled={pending} className="min-h-11 w-full rounded-[var(--control-radius)] bg-ink px-5 font-bold text-paper disabled:opacity-60">
          {pending ? "Saving…" : "Save address"}
        </button>
      </div>
      <p role="status" className={`sm:col-span-2 ${state?.ok === false ? "text-sold" : ""}`}>{state?.message}</p>
    </form>
  );
}
