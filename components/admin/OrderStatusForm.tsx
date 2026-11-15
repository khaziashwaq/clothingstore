"use client";

import { useActionState, useState } from "react";
import { updateOrderStatus } from "@/lib/admin/order-actions";
import { ORDER_STATUS_LABELS } from "@/lib/commerce/order-labels";

const field = "min-h-10 w-full rounded-[var(--control-radius)] border border-rule bg-paper-raised px-3";

export function OrderStatusForm({ orderId, status, next }: { orderId: string; status: string; next: string[] }) {
  const [state, action, pending] = useActionState(updateOrderStatus, null);
  const [to, setTo] = useState(next[0] ?? "");
  if (!next.length) return <p className="text-ink-soft">This order is complete. Nothing more to do.</p>;
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="from" value={status} />
      <label className="flex flex-col gap-1">Move to
        <select name="to" value={to} onChange={(e) => setTo(e.target.value)} className={field}>
          {next.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>)}
        </select>
      </label>
      {to === "shipped" && (
        <>
          <label className="flex flex-col gap-1">Courier<input name="courier" required className={field} placeholder="Delhivery, Blue Dart, India Post…" /></label>
          <label className="flex flex-col gap-1">Tracking number<input name="trackingNumber" required className={field} /></label>
          <label className="flex flex-col gap-1">Tracking link (optional)<input name="trackingUrl" type="url" className={field} /></label>
        </>
      )}
      {to === "refunded" && <p className="text-sm text-warn">This sends the full amount back to the customer through Razorpay.</p>}
      <label className="flex flex-col gap-1">Note for the history (optional)<input name="note" className={field} /></label>
      <button type="submit" disabled={pending} className="min-h-10 rounded-[var(--control-radius)] bg-accent font-bold text-accent-ink disabled:opacity-60">
        {pending ? "Updating…" : `Mark as ${ORDER_STATUS_LABELS[to]?.toLowerCase()}`}
      </button>
      <p role="status" className={state?.ok === false ? "text-sold" : "text-ok"}>{state?.message}</p>
    </form>
  );
}
