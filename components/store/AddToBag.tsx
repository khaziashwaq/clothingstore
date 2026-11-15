"use client";

import Link from "next/link";
import { useState } from "react";
import { openBag } from "@/lib/cart/events";
import { useCart } from "@/lib/cart/store";
import { formatPaise } from "@/lib/money";

type Variant = { id: string; size: string; price: number; available: number };

export function AddToBag({ storeId, variants }: { storeId: string; variants: Variant[] }) {
  const cart = useCart(storeId);
  const inStock = variants.filter((v) => v.available > 0);
  const [variantId, setVariantId] = useState(inStock.length === 1 ? inStock[0].id : "");
  const [added, setAdded] = useState(false);

  if (!inStock.length) {
    return <p className="rounded-[var(--control-radius)] bg-paper-raised p-4 font-bold">Sold. This piece has found a new home.</p>;
  }

  const selected = variants.find((v) => v.id === variantId);
  const inBag = cart.lines.find((line) => line.variantId === variantId)?.quantity ?? 0;
  const atLimit = selected ? inBag >= selected.available : false;

  return (
    <div className="flex flex-col gap-4">
      {variants.length > 1 && (
        <fieldset>
          <legend className="pb-2 font-bold">Size</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <label
                key={v.id}
                className={`inline-flex min-h-11 min-w-14 cursor-pointer items-center justify-center rounded-[var(--control-radius)] border px-4 has-[:checked]:bg-ink has-[:checked]:text-paper ${
                  v.available ? "border-rule" : "cursor-not-allowed border-dashed text-ink-soft line-through"
                } has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2`}
              >
                <input type="radio" name="size" value={v.id} disabled={!v.available} checked={variantId === v.id} onChange={() => { setVariantId(v.id); setAdded(false); }} className="sr-only" />
                {v.size}
                {!v.available && <span className="sr-only"> (sold out)</span>}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <button
        type="button"
        disabled={!selected || atLimit}
        onClick={() => {
          if (!selected) return;
          cart.add(selected.id);
          setAdded(true);
          openBag();
        }}
        className="min-h-13 rounded-[var(--control-radius)] bg-ink px-6 text-lg font-bold text-paper disabled:opacity-50"
      >
        {!selected ? "Choose a size" : atLimit ? "All available units are in your bag" : `Add to bag, ${formatPaise(selected.price)}`}
      </button>
      <p role="status" className="min-h-6">
        {added && (
          <>
            Added to your bag. <Link href="/cart" className="underline underline-offset-4">View bag</Link>
          </>
        )}
      </p>
    </div>
  );
}
