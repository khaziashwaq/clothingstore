import Image from "next/image";
import Link from "next/link";
import { imageUrl, type ArchiveIssue } from "@/lib/storefront/catalog";
import { issueLabel, weekLabel } from "@/lib/storefront/issues";

/**
 * The archive on the homepage: the latest issues (weeks with listings), each a
 * line in the index with its real dates and counts and a contact strip of the
 * pieces in it. Sold pieces stay, marked, because that is what an archive is.
 */
export function ArchiveIssues({ issues }: { issues: ArchiveIssue[] }) {
  if (!issues.length) return null;
  return (
    <section aria-labelledby="archive-heading" className="mt-24 bg-ink pt-16 pb-20 text-paper md:mt-32 md:pt-20 md:pb-24">
      <div className="mx-auto max-w-[1440px] px-4 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="ua-mono text-[var(--on-dark-soft)]">Every drop, kept on file</p>
            <h2 id="archive-heading" className="display ua-xerox mt-2 text-[clamp(3rem,8vw,7.5rem)]">The archive is open</h2>
          </div>
          <Link href="/archive" className="nav-link ua-mono inline-flex min-h-11 items-center">See every issue</Link>
        </div>
        <ol className="mt-10 border-t border-paper/30">
          {issues.map((issue) => (
            <li key={issue.week} className="grid gap-5 border-b border-paper/30 py-7 md:grid-cols-12 md:gap-6">
              <div className="flex flex-col gap-3 md:col-span-4">
                <Link href={`/archive#issue-${issue.number}`} className="group w-fit">
                  <span className="display text-[clamp(2.6rem,5vw,4.5rem)] group-hover:underline group-hover:decoration-[var(--rust)] group-hover:decoration-4 group-hover:underline-offset-8">{issueLabel(issue.number)}</span>
                </Link>
                <p className="ua-stamp w-fit text-paper">Week of {weekLabel(issue.week)}</p>
                <p className="ua-mono text-[var(--on-dark-soft)]">
                  {issue.pieces.length} listed / {issue.available} still available
                </p>
              </div>
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:col-span-8">
                {issue.pieces.filter((p) => p.image).slice(0, 5).map((p, i) => (
                  <li key={p.id} className={i > 2 ? "max-sm:hidden" : ""}>
                    <Link href={`/products/${p.slug}`} className="group relative block aspect-[3/4] overflow-hidden bg-paper/10">
                      <Image src={imageUrl(p.image!)} alt={p.title} fill sizes="(min-width: 768px) 13vw, 30vw"
                        className={`object-cover transition-transform duration-500 group-hover:scale-[1.05] motion-reduce:transition-none ${p.available ? "" : "grayscale"}`} />
                      {!p.available && <span className="ua-sticker absolute bottom-2 left-2 bg-paper text-ink">Sold</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
