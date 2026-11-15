import Image from "next/image";
import Link from "next/link";
import { imageUrl, type ProductCard, type Storefront } from "@/lib/storefront/catalog";
import { EDITORIAL_DEFAULTS } from "@/lib/storefront/settings";
import { Parallax } from "./Parallax";

const season = (date = new Date()) => {
  const m = date.getMonth();
  const name = m <= 1 || m === 11 ? "Winter" : m <= 4 ? "Spring" : m <= 7 ? "Summer" : "Autumn";
  return `${name} ${m === 11 ? date.getFullYear() + 1 : date.getFullYear()}`;
};

/**
 * The magazine-cover hero: an oversized didone headline laid across two offset
 * photographs, with a narrow column of condensed labels. Labels state only facts.
 */
export function EditorialHero({ storefront, covers, available }: { storefront: Storefront; covers: ProductCard[]; available: number }) {
  const hero = storefront.settings.branding.hero;
  const heading = hero.heading || EDITORIAL_DEFAULTS.heroHeading;
  const main = hero.image_path ?? covers[0]?.image ?? null;
  const second = covers[1]?.image ?? null;
  return (
    <section aria-labelledby="hero-heading" className="relative mx-auto max-w-[1440px] overflow-hidden px-4 pt-8 pb-16 md:px-8 md:pt-12">
      <div className="grid grid-cols-12 gap-x-4">
        <ul className="label col-span-12 flex flex-wrap gap-x-6 gap-y-1 text-ink-soft md:col-span-2 md:flex-col md:pt-4" aria-label="About this edit">
          <li>{season()}</li>
          <li>{available} {available === 1 ? "piece" : "pieces"} in the archive</li>
          <li>{storefront.store.name}</li>
        </ul>
        <h1 id="hero-heading" className="display relative z-10 col-span-12 mt-4 text-[clamp(3.4rem,10.5vw,10.5rem)] leading-[0.86] [text-wrap:balance] md:col-span-10 md:mt-0">
          {heading}
        </h1>
      </div>

      <div className="relative mt-[-0.6em] grid grid-cols-12 gap-4 text-[clamp(3.4rem,10.5vw,10.5rem)]">
        {main && (
          <div className="relative col-span-12 aspect-[4/5] overflow-hidden bg-paper-raised md:col-span-6 md:col-start-6 md:aspect-[5/6]">
            <Image src={imageUrl(main)} alt="" fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
        )}
        <div className="col-span-12 flex flex-col gap-8 text-base md:col-span-4 md:col-start-2 md:row-start-1 md:pt-[2.2em]">
          {second && (
            <Parallax className="-mt-24 w-1/2 md:mt-0 md:w-4/5">
              <div className="relative aspect-[3/4] overflow-hidden bg-paper-raised">
                <Image src={imageUrl(second)} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
              </div>
            </Parallax>
          )}
          <div className="flex flex-col items-start gap-5">
            {hero.subheading && <p className="max-w-sm text-lg">{hero.subheading}</p>}
            <Link href="/shop" className="inline-flex min-h-12 items-center bg-ink px-7 text-paper transition-colors hover:bg-accent">
              {hero.cta_label === "Shop new arrivals" ? "Shop the collection" : hero.cta_label}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
