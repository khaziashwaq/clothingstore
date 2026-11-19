import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/store/ProductCard";
import { archiveIssues, getStorefront } from "@/lib/storefront/catalog";
import { issueLabel, weekLabel } from "@/lib/storefront/issues";
import { savedProductIds } from "@/lib/storefront/wishlist-data";

export const metadata: Metadata = { title: "New in" };

/** New in: the latest issue, meaning the pieces listed in the most recent week with listings. */
export default async function NewInPage() {
  const storefront = await getStorefront();
  if (!storefront) notFound();
  const [issues, saved] = await Promise.all([archiveIssues(200), savedProductIds()]);
  const issue = issues[0];
  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-10 md:px-8">
      {issue && <p className="ua-mono label text-ink-soft">{issueLabel(issue.number)} / week of {weekLabel(issue.week)}</p>}
      <h1 className="display mt-2 text-[clamp(3.4rem,10vw,9rem)] leading-[0.88]">New in</h1>
      {issue ? (
        <>
          <p className="mt-4 mb-12 max-w-xl text-lg">
            {issue.pieces.length} {issue.pieces.length === 1 ? "piece" : "pieces"} in the latest drop, {issue.available} still available.
            {issues.length > 1 && <> Older drops are in <Link href="/archive" className="underline underline-offset-4">the archive</Link>.</>}
          </p>
          <ProductGrid products={issue.pieces} storeId={storefront.store.id} savedIds={saved} back="/new" priorityCount={4} />
        </>
      ) : (
        <div className="flex flex-col items-start gap-4 py-16">
          <p className="text-lg">No drops yet. New pieces are being photographed.</p>
          <Link href="/shop" className="underline underline-offset-4">Go to the shop</Link>
        </div>
      )}
    </div>
  );
}
