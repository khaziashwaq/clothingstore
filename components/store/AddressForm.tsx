"use client";

import { useActionState, type InputHTMLAttributes } from "react";
import { saveAddress } from "@/lib/storefront/account-actions";

const field = "min-h-11 w-full rounded-[var(--control-radius)] border border-rule bg-paper px-3 aria-[invalid=true]:border-2 aria-[invalid=true]:border-sold";

export function AddressForm() {
  const [state, action, pending] = useActionState(saveAddress, null);
  const errors = state?.fieldErrors ?? {};
  // React clears a form after its action runs; on a failed save, put back what was typed.
  const kept = state?.ok === false ? state.values ?? {} : {};

  const input = (name: string, label: string, props: InputHTMLAttributes<HTMLInputElement> = {}, wide = false) => (
    <label className={`flex flex-col gap-1 ${wide ? "sm:col-span-2" : ""}`}>
      {label}
      <input name={name} defaultValue={kept[name]} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `address-${name}-error` : undefined} className={field} {...props} />
      {errors[name] && <span id={`address-${name}-error`} className="text-sm text-sold">{errors[name]}</span>}
    </label>
  );

  return (
    // The key remounts the fields after each save, so defaultValue applies again.
    <form key={JSON.stringify(state)} action={action} className="grid gap-3 sm:grid-cols-2">
      {input("name", "Full name", { required: true, autoComplete: "name" })}
      {input("phone", "Mobile number", { required: true, inputMode: "numeric", maxLength: 10, autoComplete: "tel-national" })}
      {input("line1", "House, building, street", { required: true, autoComplete: "address-line1" }, true)}
      {input("line2", "Area, landmark (optional)", { autoComplete: "address-line2" }, true)}
      {input("city", "City", { required: true, autoComplete: "address-level2" })}
      {input("state", "State", { required: true, autoComplete: "address-level1" })}
      {input("postalCode", "PIN code", { required: true, inputMode: "numeric", maxLength: 6, autoComplete: "postal-code" })}
      <div className="flex items-end">
        <button type="submit" disabled={pending} className="min-h-11 w-full rounded-[var(--control-radius)] bg-ink px-5 font-bold text-paper disabled:opacity-60">
          {pending ? "Saving…" : "Save address"}
        </button>
      </div>
      <p role="status" className={`sm:col-span-2 ${state?.ok === false ? "text-sold" : ""}`}>{state?.message}</p>
    </form>
  );
}
