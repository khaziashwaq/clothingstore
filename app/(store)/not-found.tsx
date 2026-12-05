import Link from "next/link";

/** A missing piece, collection or page: say so, inside the store's own header and footer. */
export default function StoreNotFound() {
  return (
    <div className="mx-auto flex max-w-[1440px] flex-col items-start gap-5 px-4 py-24 md:px-8">
      <p className="ua-mono label text-ink-soft">404</p>
      <h1 className="display text-[clamp(2.6rem,6vw,5rem)] leading-[0.95]">We couldn't find that page.</h1>
      <p className="max-w-lg text-lg">The link may be old, or the piece may have been taken down. Most pieces here are one of one, so once they're gone, they're gone.</p>
      <div className="flex flex-wrap items-center gap-4">
        <Link href="/shop" className="inline-flex min-h-12 items-center bg-ink px-6 font-semibold text-paper">Go to the shop</Link>
        <Link href="/search" className="inline-flex min-h-12 items-center underline underline-offset-4">Search</Link>
      </div>
    </div>
  );
}
