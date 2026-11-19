import Image from "next/image";
import Link from "next/link";
import { formatPaise } from "@/lib/money";
import { imageUrl, type ArchiveIssue, type ProductCard, type Storefront } from "@/lib/storefront/catalog";
import { issueLabel, weekLabel } from "@/lib/storefront/issues";
import { ARCHIVE_DEFAULTS } from "@/lib/storefront/settings";
import { archiveRef } from "../ProductCard";

/**
 * Underground Archive cover: a zine's front page. A strip of real issue details,
 * the cover shot (the newest piece, or the owner's own photograph) taped down
 * on the left, the headline cut in across it, and the next piece pinned at an
 * angle with a marker note that only says what is true about it.
 */
export function ArchiveHero({ storefront, covers, issue, available }: {
  storefront: Storefront; covers: ProductCard[]; issue: ArchiveIssue | null; available: number;
}) {
  const hero = storefront.settings.branding.hero;
  const heading = hero.heading || ARCHIVE_DEFAULTS.heroHeading;
  const statement = hero.subheading || "Pre-loved. Re-discovered. Independent finds and old favourites, ready for another life.";
  const cta = hero.cta_label === "Shop new arrivals" ? "Shop the drop" : hero.cta_label;
  const pool = covers.filter((c) => c.image && c.available);
  const cover = hero.image_path ? null : pool[0];
  const second = hero.image_path ? pool[0] : pool[1];
  const mainImage = hero.image_path ?? cover?.image ?? null;

  return (
    <section aria-labelledby="hero-heading" className="relative mx-auto max-w-[1440px] overflow-x-clip px-4 pt-4 pb-14 md:px-8 md:pb-20">
      <ul aria-label="This issue" className="ua-mono flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-y-2 border-ink py-2 text-ink">
        {issue && <li>{issueLabel(issue.number)}</li>}
        {issue && <li className="max-sm:hidden">Week of {weekLabel(issue.week)}</li>}
        <li>{available} {available === 1 ? "piece" : "pieces"} online</li>
        <li className="max-md:hidden">{storefront.store.name} archive</li>
      </ul>

      <div className="relative mt-8 grid grid-cols-12 gap-x-4 gap-y-8 md:mt-10 md:gap-x-6">
        {/* The headline sits over the cover's right edge on large screens. */}
        <div className="relative z-20 col-span-12 lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:-ml-24 lg:pt-6">
          <h1 id="hero-heading" className="display ua-xerox text-[clamp(3.6rem,10.5vw,10.5rem)] leading-[0.86] [text-wrap:balance]">
            <span className="enter-rise"><span>{heading}</span></span>
          </h1>
        </div>

        {mainImage && (
          <figure className="relative col-span-12 sm:col-span-10 lg:col-span-7 lg:col-start-1 lg:row-start-1 lg:row-span-2">
            <Link href={cover ? `/products/${cover.slug}` : "/new"} aria-label={cover ? `Cover piece: ${cover.title}` : cta}
              className="ua-tape enter-settle group relative block aspect-[4/5] bg-paper-raised ring-1 ring-ink">
              <span className="absolute inset-0 overflow-hidden">
                <Image src={imageUrl(mainImage)} alt="" fill priority sizes="(min-width: 1024px) 56vw, (min-width: 640px) 80vw, 100vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none" />
              </span>
              {issue && <span className="ua-stamp absolute right-4 bottom-4 z-10 bg-paper/90 text-[var(--rust)]">{issueLabel(issue.number)}</span>}
            </Link>
            {cover && (
              <figcaption className="ua-mono mt-3 flex flex-wrap justify-between gap-x-4 text-ink-soft">
                <span>{archiveRef(cover.id)} / {cover.title}</span>
                <span className="text-ink">{formatPaise(cover.price)}</span>
              </figcaption>
            )}
          </figure>
        )}

        <div className="relative col-span-12 flex flex-col gap-8 lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:self-end">
          <p className="max-w-md text-lg leading-relaxed">{statement}</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/new" className="ua-promo inline-flex min-h-13 items-center gap-3 bg-ink px-7 text-xl text-paper transition-colors">
              {cta}
              <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
            </Link>
            <Link href="/archive" className="nav-link ua-mono inline-flex min-h-11 items-center">Browse the archive</Link>
          </div>

          {second?.image && (
            <div className="relative mt-2 w-[62%] self-end sm:w-[46%] lg:w-[58%]">
              <Link href={`/products/${second.slug}`} className="ua-tape block rotate-[2.5deg] bg-paper-raised p-2 pb-3 ring-1 ring-ink/30 shadow-[0_18px_30px_-22px_rgb(34_35_33/0.9)] transition-transform hover:rotate-0 motion-reduce:transition-none">
                <span className="relative block aspect-[3/4] overflow-hidden">
                  <Image src={imageUrl(second.image)} alt="" fill sizes="(min-width: 1024px) 22vw, 50vw" className="object-cover" />
                </span>
                <span className="ua-mono mt-2 block truncate text-ink">{second.title}</span>
                <span className="ua-mono block text-ink-soft">{formatPaise(second.price)}</span>
              </Link>
              {second.units === 1 && (
                <p className="ua-hand pointer-events-none absolute -left-24 top-6 flex -rotate-6 items-start gap-1 text-xl text-[var(--rust)] max-sm:-left-20 max-sm:text-lg">
                  only one<br />of these
                  <svg aria-hidden viewBox="0 0 60 30" className="mt-3 w-12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M2 8c16 2 32 6 50 16M44 26l8-2-3-8" /></svg>
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** A black band between hero and feed: one line in Anton, torn top and bottom. */
export function ArchiveStatement({ text }: { text: string }) {
  return (
    <div className="text-ink" aria-hidden>
      <div className="ua-rip flip" />
      <p className="display overflow-hidden bg-ink py-5 text-center text-[clamp(2.4rem,7vw,6rem)] whitespace-nowrap text-paper">
        {text} <span className="text-[var(--concrete)]">{text}</span> {text}
      </p>
      <div className="ua-rip" />
    </div>
  );
}
