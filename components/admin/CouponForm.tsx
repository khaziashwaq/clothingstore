"use client";

import { useActionState, useState } from "react";
import { createCoupon } from "@/lib/admin/coupon-actions";

const field = "min-h-10 w-full rounded-[var(--control-radius)] border border-rule bg-paper-raised px-3";

export function CouponForm({ products }: { products: { id: string; title: string }[] }) {
  const [state, action, pending] = useActionState(createCoupon, null);
  const [kind, setKind] = useState("percent");
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <form action={action} className="grid gap-3 rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4 sm:grid-cols-2">
      <h2 className="font-bold sm:col-span-2">New discount code</h2>
      <label className="flex flex-col gap-1">Code<input name="code" required className={`${field} uppercase`} placeholder="WINTER20" /></label>
      <label className="flex flex-col gap-1">Type
        <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)} className={field}><option value="percent">Percentage off</option><option value="fixed">Fixed amount off (₹)</option></select>
      </label>
      <label className="flex flex-col gap-1">{kind === "percent" ? "Percent off" : "Amount off (₹)"}<input name="value" required inputMode="decimal" className={field} /></label>
      <label className="flex flex-col gap-1">Minimum order (₹, optional)<input name="minOrder" inputMode="decimal" className={field} /></label>
      <label className="flex flex-col gap-1">Starts (optional)<input name="startsAt" type="date" className={field} /></label>
      <label className="flex flex-col gap-1">Expires (optional)<input name="expiresAt" type="date" className={field} /></label>
      <label className="flex flex-col gap-1">Total uses allowed (optional)<input name="usageLimit" inputMode="numeric" className={field} /></label>
      <label className="flex flex-col gap-1">Only these products (optional)
        <select multiple value={selected} onChange={(e) => setSelected(Array.from(e.target.selectedOptions, (o) => o.value))} className={`${field} h-28`}>
          {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </label>
      <input type="hidden" name="productIds" value={selected.join(",")} />
      <button type="submit" disabled={pending} className="min-h-10 rounded-[var(--control-radius)] bg-accent font-bold text-accent-ink disabled:opacity-60 sm:col-span-2">{pending ? "Creating…" : "Create code"}</button>
      <p role="status" className={`sm:col-span-2 ${state?.ok === false ? "text-sold" : "text-ok"}`}>{state?.message}</p>
    </form>
  );
}
