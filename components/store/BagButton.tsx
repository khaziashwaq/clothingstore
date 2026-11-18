"use client";

import { cartCount } from "@/lib/cart/lines";
import { openBag } from "@/lib/cart/events";
import { useCart } from "@/lib/cart/store";
import { BagIcon } from "./Icons";

/** Opens the bag drawer. The count is announced as part of the button's name, not as a separate badge. */
export function BagButton({ storeId, stacked = false }: { storeId: string; stacked?: boolean }) {
  const count = cartCount(useCart(storeId).lines);
  return (
    <button type="button" onClick={openBag} aria-label={`Bag, ${count} ${count === 1 ? "item" : "items"}`}
      className={`relative inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 px-2 ${stacked ? "flex-col gap-0.5 text-xs" : ""}`}>
      <span className="relative">
        <BagIcon />
        {count > 0 && <span key={count} aria-hidden className="bag-pop absolute -top-1.5 -right-2 flex min-w-4 items-center justify-center rounded-full bg-highlight px-1 text-[0.65rem] font-bold text-paper tabular-nums">{count}</span>}
      </span>
      <span className={stacked ? "" : "max-md:sr-only"}>Bag</span>
    </button>
  );
}
