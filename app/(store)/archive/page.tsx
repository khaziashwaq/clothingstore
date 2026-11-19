import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/store/ProductCard";
import { archiveIssues, getStorefront } from "@/lib/storefront/catalog";
import { issueLabel, weekLabel } from "@/lib/storefront/issues";
import { savedProductIds } from "@/lib/storefront/wishlist-data";

export const metadata: Metadata = { title: "Archive" };

/**
 * Every issue the store has published: one per week with listings, newest first,
 * sold pieces included and marked. Built only from real listing dates.
 */
export default async function ArchivePage() {
  const storefront = await getStorefront();
  if (!storefront) notFound();
  const [issues, saved] = await Promise.all([archiveIssues(), savedProductIds()]);
  const total = issues.reduce((n, i) => n + i.pieces.length, 0);
  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-10 md:px-8">
      <p className="ua-mono label text-ink-soft">{issues.length} {issues.length === 1 ? "issue" : "issues"} / {total} pieces on file</p>
      <h1 className="display ua-xerox mt-2 text-[clamp(3.4rem,10vw,9rem)] leading-[0.88]">The archive</h1>
      <p className="mt-4 max-w-xl text-lg">Every drop we've listed, week by week. Sold pieces stay on file so you can see what's come through.</p>
      {issues.length > 1 && (
        <nav aria-label="Issues" className="mt-8">
          <ul className="flex flex-wrap gap-2">
            {issues.map((i) => (
              <li key={i.week}><a href={`#issue-${i.number}`} className="ua-mono inline-flex min-h-11 items-center border border-ink px-3 hover:bg-ink hover:text-paper">{issueLabel(i.number)}</a></li>
            ))}
          </ul>
        </nav>
      )}
      {issues.length ? issues.map((issue) => (
        <section key={issue.week} id={`issue-${issue.number}`} aria-labelledby={`issue-${issue.number}-heading`} className="scroll-mt-28 pt-16">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-3">
            <h2 id={`issue-${issue.number}-heading`} className="display text-[clamp(2.4rem,5vw,4.5rem)]">{issueLabel(issue.number)}</h2>
            <p className="ua-mono label flex flex-wrap gap-x-4 text-ink-soft">
              <span>Week of {weekLabel(issue.week)}</span>
              <span>{issue.pieces.length} listed / {issue.available} available</span>
            </p>
          </div>
          <ProductGrid products={issue.pieces} storeId={storefront.store.id} savedIds={saved} back={`/archive#issue-${issue.number}`} />
        </section>
      )) : (
        <div className="flex flex-col items-start gap-4 py-16">
          <p className="text-lg">Nothing's on file yet. The first issue appears here as soon as pieces are listed.</p>
          <Link href="/shop" className="underline underline-offset-4">Go to the shop</Link>
        </div>
      )}
    </div>
  );
}
