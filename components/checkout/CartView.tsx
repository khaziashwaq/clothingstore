"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { quoteCart, type Quote } from "@/lib/commerce/checkout-actions";
import { useCart } from "@/lib/cart/store";
import { formatPaise } from "@/lib/money";
import { imageUrl } from "@/lib/storefront/catalog-shared";

function BagSkeleton({ rows }: { rows: number }) {
  return (
    <div role="status" aria-label="Loading your bag" className="flex flex-col gap-4">
      {Array.from({ length: rows }, (_, i) => <div key={i} className="flex gap-4"><div className="skeleton aspect-[4/5] w-24" /><div className="flex flex-1 flex-col gap-2"><div className="skeleton h-4 w-3/4" /><div className="skeleton h-4 w-1/3" /></div></div>)}
    </div>
  );
}

export function CartView({ storeId, compact = false, onNavigate }: { storeId: string; compact?: boolean; onNavigate?: () => void }) {
  const cart = useCart(storeId);
  const key = JSON.stringify(cart.lines);
  // A quote is only shown for the exact bag it was priced for; while the bag
  // changes, the skeleton shows instead of stale lines or totals.
  const [priced, setPriced] = useState<{ key: string; quote: Quote | null } | null>(null);
  const quote = priced?.key === key ? priced.quote : null;
  const loading = priced?.key !== key;

  useEffect(() => {
    // Nothing to price until the bag has been read, or when it's empty.
    if (!cart.ready || key === "[]") return;
    let live = true;
    quoteCart(JSON.parse(key)).then((result) => {
      if (live) setPriced({ key, quote: result });
    });
    return () => { live = false; };
  }, [key, cart.ready]);

  if (!cart.ready) return <BagSkeleton rows={2} />;
  if (!cart.lines.length) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="prose-body text-lg">Your bag is empty.</p>
        <Link href="/shop" onClick={onNavigate} className="inline-flex min-h-12 items-center rounded-[var(--control-radius)] bg-ink px-6 font-bold text-paper">Browse the shop</Link>
      </div>
    );
  }
  if (!quote) {
    return loading ? <BagSkeleton rows={cart.lines.length} /> : <p role="status">We couldn't load your bag. Refresh to try again.</p>;
  }

  const blocked = quote.unavailable.length > 0;
  return (
    <div className={compact ? "flex flex-col gap-6" : "grid gap-10 lg:grid-cols-[2fr_1fr]"}>
      <ul className="flex flex-col divide-y divide-rule border-y border-rule" aria-busy={loading}>
        {cart.lines.map((line) => {
          const item = quote.lines.find((l) => l.variantId === line.variantId);
          const gone = quote.unavailable.includes(line.variantId);
          return (
            <li key={line.variantId} className="flex gap-4 py-5">
              <div className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-[var(--card-radius)] bg-paper-raised">
                {item?.image && <Image src={imageUrl(item.image)} alt="" fill sizes="96px" className="object-cover" />}
              </div>
              <div className="flex flex-1 flex-col gap-1">
                <p className="font-bold">{item?.title ?? "This piece is no longer listed"}</p>
                {item && <p className="text-ink-soft">Size {item.size}</p>}
                {item && <p>{formatPaise(item.price)}</p>}
                {gone && <p className="font-bold text-sold">{item && item.available > 0 ? `Only ${item.available} left` : "Sold. Remove it to check out."}</p>}
                <div className="mt-auto flex items-center gap-4">
                  {item && item.available > 1 && (
                    <label className="flex items-center gap-2 text-sm">
                      Qty
                      <select value={line.quantity} onChange={(e) => cart.update(line.variantId, Number(e.target.value))} className="min-h-11 rounded-[var(--control-radius)] border border-rule bg-paper px-2">
                        {Array.from({ length: Math.min(item.available, 10) }, (_, i) => i + 1).map((n) => <option key={n}>{n}</option>)}
                      </select>
                    </label>
                  )}
                  <button type="button" onClick={() => cart.update(line.variantId, 0)} className="min-h-11 text-sm underline underline-offset-4">Remove</button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <aside className={`flex flex-col gap-4 ${compact ? "" : "lg:sticky lg:top-24 lg:self-start"}`} aria-label="Order summary">
        <dl className="grid grid-cols-[1fr_auto] gap-y-2">
          <dt>Subtotal</dt><dd className="text-right tabular-nums">{formatPaise(quote.totals.subtotal)}</dd>
          <dt>Shipping</dt><dd className="text-right tabular-nums">{quote.totals.shipping ? formatPaise(quote.totals.shipping) : "Free"}</dd>
          <dt className="border-t border-rule pt-2 font-bold">Total</dt><dd className="border-t border-rule pt-2 text-right font-bold tabular-nums">{formatPaise(quote.totals.total)}</dd>
        </dl>
        <p className="text-sm text-ink-soft">Discount codes go on the next step.</p>
        {blocked ? (
          <p role="alert" className="font-bold text-sold">Remove the sold pieces to check out.</p>
        ) : (
          <Link href="/checkout" onClick={onNavigate} className="inline-flex min-h-12 items-center justify-center rounded-[var(--control-radius)] bg-ink px-6 font-bold text-paper">Check out</Link>
        )}
      </aside>
    </div>
  );
}
