"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { CartView } from "@/components/checkout/CartView";
import { OPEN_BAG } from "@/lib/cart/events";

/** The bag as a drawer from the right. Native dialog: focus is trapped and Esc closes it. */
export function BagDrawer({ storeId }: { storeId: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const open = () => ref.current?.showModal();
    window.addEventListener(OPEN_BAG, open);
    return () => window.removeEventListener(OPEN_BAG, open);
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label="Your bag"
      onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
      className="bag-drawer m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-paper p-0 text-ink backdrop:bg-ink/40"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-rule px-5 py-4">
          <h2 className="display text-3xl">Your bag</h2>
          <button type="button" onClick={() => ref.current?.close()} className="min-h-11 px-2 underline underline-offset-4">Close</button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <CartView storeId={storeId} compact onNavigate={() => ref.current?.close()} />
        </div>
        <div className="border-t border-rule px-5 py-3 text-center">
          <Link href="/cart" onClick={() => ref.current?.close()} className="label underline underline-offset-4">Open the full bag page</Link>
        </div>
      </div>
    </dialog>
  );
}
