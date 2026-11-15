import Link from "next/link";
import { Hero } from "@/components/store/Hero";
import { ProductGrid } from "@/components/store/ProductCard";
import { PlatformHome } from "@/components/platform/PlatformHome";
import { catalogueFacets, getStorefront, listCollections, newArrivals, trending } from "@/lib/storefront/catalog";

function Section({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-20 md:px-8">
      <div className="mb-8 flex items-end justify-between gap-4">
        <h2 className="display text-4xl md:text-5xl">{title}</h2>
        {href && (
          <Link href={href} className="inline-flex min-h-11 items-center underline underline-offset-4">
            See all
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export default async function HomePage() {
  const storefront = await getStorefront();
  if (!storefront) return <PlatformHome />;

  const sections = storefront.settings.homepage.sections;
  const [arrivals, popular, facets, collections] = await Promise.all([
    newArrivals(8),
    sections.includes("trending") ? trending(4) : [],
    sections.includes("categories") ? catalogueFacets() : null,
    sections.includes("collections") ? listCollections({ featuredOnly: true }) : [],
  ]);

  return (
    <>
      {sections.includes("hero") && <Hero storefront={storefront} cover={arrivals[0]} />}
      {sections.map((section) => {
        switch (section) {
          case "new_arrivals":
            return arrivals.length ? (
              <Section key={section} title="Just in" href="/shop">
                <ProductGrid products={arrivals} priorityCount={4} />
              </Section>
            ) : (
              <Section key={section} title="Just in">
                <p className="prose-body text-ink-soft">New pieces are on their way. Check back soon.</p>
              </Section>
            );
          case "categories":
            return facets?.categories.length ? (
              <Section key={section} title="Shop by category">
                <ul className="flex flex-wrap gap-3">
                  {facets.categories.map((category) => (
                    <li key={category.slug}>
                      <Link
                        href={`/shop?category=${category.slug}`}
                        className="inline-flex min-h-12 items-center rounded-[var(--control-radius)] border border-rule px-5 text-lg hover:bg-ink hover:text-paper"
                      >
                        {category.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null;
          case "collections":
            return collections.length ? (
              <Section key={section} title="Collections">
                <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {collections.map((collection) => (
                    <li key={collection.id}>
                      <Link href={`/collections/${collection.slug}`} className="flex flex-col gap-2 hover:underline">
                        <span className="display text-3xl">{collection.name}</span>
                        {collection.description && <span className="text-ink-soft">{collection.description}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null;
          case "trending":
            return popular.length ? (
              <Section key={section} title="Most wanted" href="/shop?sort=popular">
                <ProductGrid products={popular} />
              </Section>
            ) : null;
          default:
            return null;
        }
      })}
    </>
  );
}
