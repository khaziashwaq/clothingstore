"use client";

import Link from "next/link";
import { cartCount } from "@/lib/cart/lines";
import { useCart } from "@/lib/cart/store";

export function CartLink({ storeId }: { storeId: string }) {
  const count = cartCount(useCart(storeId).lines);
  return (
    <Link href="/cart" className="inline-flex min-h-11 items-center gap-1.5 px-2 hover:underline">
      Bag
      <span
        className="inline-flex min-w-6 items-center justify-center rounded-[var(--control-radius)] bg-ink px-1.5 text-sm text-paper tabular-nums"
        aria-label={`${count} ${count === 1 ? "item" : "items"}`}
      >
        {count}
      </span>
    </Link>
  );
}
