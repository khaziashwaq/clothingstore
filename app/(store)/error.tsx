"use client";

import Link from "next/link";

/** Something failed while loading a store page: say so plainly and offer a retry. */
export default function StoreError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto flex max-w-[1440px] flex-col items-start gap-5 px-4 py-24 md:px-8">
      <p className="ua-mono label text-ink-soft">Page didn't load</p>
      <h1 className="display text-[clamp(2.6rem,6vw,5rem)] leading-[0.95]">That page didn't load.</h1>
      <p className="max-w-lg text-lg">The connection dropped or the server had a problem. Nothing in your bag has been lost. Try again, or head back to the shop.</p>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={reset} className="min-h-12 cursor-pointer bg-ink px-6 font-semibold text-paper">Try again</button>
        <Link href="/shop" className="inline-flex min-h-12 items-center underline underline-offset-4">Go to the shop</Link>
      </div>
    </div>
  );
}
