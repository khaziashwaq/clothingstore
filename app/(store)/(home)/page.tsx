import Link from "next/link";
import type { ReactNode } from "react";
import { PlatformHome } from "@/components/platform/PlatformHome";
import { EditorialCollections } from "@/components/store/EditorialCollections";
import { EditorialHero } from "@/components/store/EditorialHero";
import { Y2KHero } from "@/components/store/Y2KHero";
import { SleazeHero } from "@/components/store/SleazeHero";
import { AestheticCards } from "@/components/store/AestheticCards";
import { ThriftDiaries } from "@/components/store/ThriftDiaries";
import { SocialStrip } from "@/components/store/SocialStrip";
import { ArchiveHero, ArchiveStatement } from "@/components/store/underground/ArchiveHero";
import { ArchiveIssues } from "@/components/store/underground/ArchiveIssues";
import { ArchiveStory } from "@/components/store/underground/ArchiveStory";
import { CategoryTiles } from "@/components/store/underground/CategoryTiles";
import { RecentlyViewed } from "@/components/store/underground/RecentlyViewed";
import { Hero } from "@/components/store/Hero";
import { NewsletterForm } from "@/components/store/NewsletterForm";
import { ProductGrid } from "@/components/store/ProductCard";
import { Reveal } from "@/components/store/Reveal";
import { Archive } from "@/components/store/archive/Archive";
import { ContactSheet } from "@/components/store/ContactSheet";
import { Spotlight } from "@/components/store/Spotlight";
import { StatementBand } from "@/components/store/StatementBand";
import { Story } from "@/components/store/Story";
import { archiveIssues, availableCount, catalogueFacets, diaryEntries, editorialCollections, getStorefront, mostSaved, newArrivals, spotlightPiece } from "@/lib/storefront/catalog";
import { ARCHIVE_DEFAULTS, EDITORIAL_DEFAULTS, SLEAZE_DEFAULTS, type HomepageSection, Y2K_DEFAULTS, isEditorial } from "@/lib/storefront/settings";
import { savedProductIds } from "@/lib/storefront/wishlist-data";

const WEEK = 7 * 24 * 60 * 60 * 1000;
/** Pieces published in the last seven days. Shown as "This week's finds" only when there are enough to fill a row. */
const listedThisWeek = <T extends { publishedAt?: Date | string | null }>(items: T[], now = Date.now()) =>
  items.filter((item) => item.publishedAt && now - new Date(item.publishedAt).getTime() < WEEK);

/** Underground Archive reads in the order of a zine: cover, latest finds, categories, then the archive. */
const ARCHIVE_ORDER: HomepageSection[] = ["hero", "new_arrivals", "collections", "categories", "archive", "spotlight", "trending", "story", "newsletter"];

function Section({ id, title, note, href, link = "See all", children }: { id: string; title: string; note?: string; href?: string; link?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mx-auto max-w-[1440px] overflow-x-clip px-4 pt-28 md:px-8">
      <Reveal className="mb-10 flex items-end justify-between gap-4 border-b border-rule pb-4">
        <div>
          <h2 id={id} className="scroll-drift display text-[clamp(2.4rem,5vw,4.5rem)] leading-none">{title}</h2>
          {note && <p className="label mt-2 text-ink-soft">{note}</p>}
        </div>
        {href && <Link href={href} className="nav-link label inline-flex min-h-11 shrink-0 items-center">{link}</Link>}
      </Reveal>
      {children}
    </section>
  );
}

export default async function HomePage() {
  const storefront = await getStorefront();
  if (!storefront) return <PlatformHome />;
  const { store, settings } = storefront;
  // Underground Archive: magazine cover, masonry feed, category tiles, weekly issues.
  const archive = settings.theme === "underground_archive";
  const sections = archive ? ARCHIVE_ORDER.filter((s) => settings.homepage.sections.includes(s)) : settings.homepage.sections;
  const editorial = isEditorial(settings.theme);
  const y2k = settings.theme === "y2k_archive";
  // Indie Sleaze: no 3D rail, the story becomes The Thrift Diaries, Instagram sits above the newsletter.
  const sleaze = settings.theme === "indie_sleaze";

  const [arrivals, popular, facets, collections, saved, available, diaries, issues] = await Promise.all([
    newArrivals(12),
    sections.includes("trending") ? mostSaved(10) : [],
    sections.includes("categories") ? catalogueFacets() : null,
    sections.includes("collections") ? editorialCollections(archive ? 7 : 5) : [],
    savedProductIds(),
    editorial ? availableCount() : 0,
    sleaze && sections.includes("story") ? diaryEntries(4) : [],
    archive ? archiveIssues(120) : [],
  ]);
  // Skip the cover pieces so the spotlight shows something the hero hasn't.
  const spotlight = sections.includes("spotlight") ? await spotlightPiece([...arrivals.slice(2), ...arrivals.slice(0, 2)]) : null;

  return (
    <>
      {sections.map((section) => {
        switch (section) {
          case "hero":
            if (archive) return (
              <div key={section}>
                <ArchiveHero storefront={storefront} covers={arrivals} issue={issues[0] ?? null} available={available} />
                <ArchiveStatement text={ARCHIVE_DEFAULTS.statement} />
              </div>
            );
            if (sleaze) return (
              <div key={section}>
                <SleazeHero storefront={storefront} covers={arrivals} available={available} />
                <StatementBand text={SLEAZE_DEFAULTS.statement} tone="sleaze" />
              </div>
            );
            return editorial
              ? (
                <div key={section}>
                  {y2k
                    ? <Y2KHero storefront={storefront} covers={arrivals} available={available} contents={collections} />
                    : <EditorialHero storefront={storefront} covers={arrivals} available={available} contents={collections} />}
                  <StatementBand text={y2k ? Y2K_DEFAULTS.statement : EDITORIAL_DEFAULTS.statement} tone={y2k ? "pink" : "plain"} />
                </div>
              )
              : <Hero key={section} storefront={storefront} cover={arrivals[0]} />;
          case "collections":
            if (archive) return <CategoryTiles key={section} collections={collections} />;
            if (sleaze) return <AestheticCards key={section} collections={collections} />;
            return <EditorialCollections key={section} collections={collections} />;
          case "new_arrivals": {
            const fresh = listedThisWeek(arrivals);
            const thisWeek = fresh.length >= 3;
            if (archive) return (
              <Section key={section} id="arrivals-heading" title="Latest finds"
                note={issues[0] ? `${issues[0].pieces.length} listed in the latest issue / ${available} online now` : undefined}
                href="/shop" link="Shop everything">
                {arrivals.length ? <ProductGrid products={arrivals} storeId={store.id} savedIds={saved} back="/" priorityCount={2} />
                  : <p className="text-lg text-ink-soft">New pieces are being photographed. Check back soon.</p>}
              </Section>
            );
            return (
              <Section key={section} id="arrivals-heading" title={thisWeek ? "This week's finds" : "Freshly discovered"}
                note={thisWeek ? `${fresh.length} ${fresh.length === 1 ? "piece" : "pieces"} listed in the last seven days` : undefined}
                href="/shop" link="Shop everything">
                {arrivals.length ? (
                  <ProductGrid products={(thisWeek ? fresh : arrivals).slice(0, sleaze ? 8 : undefined)} storeId={store.id} savedIds={saved} back="/" />
                ) : (
                  <p className="text-lg text-ink-soft">New pieces are being photographed. Check back soon.</p>
                )}
              </Section>
            );
          }
          case "archive":
            if (archive) return <ArchiveIssues key={section} issues={issues.slice(0, 3)} />;
            if (sleaze) return null;
            return <Archive key={section} items={arrivals.filter((a) => a.available).map((a) => ({ id: a.id, slug: a.slug, title: a.title, brand: a.brand, price: a.price, image: a.image }))} />;
          case "spotlight":
            return spotlight ? <Spotlight key={section} piece={spotlight} /> : null;
          case "story":
            if (archive) return (
              <div key={section}>
                <RecentlyViewed storeId={store.id} className="pt-24 md:pt-32" />
                <ArchiveStory storefront={storefront} />
              </div>
            );
            if (sleaze) return <ThriftDiaries key={section} storefront={storefront} entries={diaries} />;
            return <Story key={section} storefront={storefront} image={arrivals[2]?.image ?? arrivals[0]?.image ?? null} />;
          case "categories":
            // Shop by aesthetic already lists the categories when there are no collections.
            if ((sleaze || archive) && collections.length) return null;
            return facets?.categories.length ? (
              <Section key={section} id="categories-heading" title="Browse by category" href="/categories" link="All categories">
                <ul className="flex flex-wrap gap-x-10 gap-y-4">
                  {facets.categories.map((category) => (
                    <li key={category.slug}>
                      <Link href={`/shop?category=${category.slug}`} className="display nav-link text-[clamp(2rem,4vw,3.5rem)] leading-none">{category.name}</Link>
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null;
          case "trending":
            // Shown once at least four pieces have been saved, so the ranking means something.
            return popular.length >= 4 ? <ContactSheet key={section} pieces={popular} /> : null;
          case "newsletter":
            return (
              <div key={section}>
              {sleaze && settings.contact.instagram && <SocialStrip instagram={settings.contact.instagram} pieces={arrivals.slice(3)} />}
              <section aria-label="Newsletter" className="mx-auto max-w-[1440px] px-4 pt-32 md:px-8">
                <Reveal className="grid grid-cols-12 gap-4 border-t border-ink pt-12">
                  <div className="col-span-12 md:col-span-8 md:col-start-3"><NewsletterForm /></div>
                </Reveal>
              </section>
              </div>
            );
          default:
            return null;
        }
      })}
    </>
  );
}
