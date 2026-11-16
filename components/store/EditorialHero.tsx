import Image from "next/image";
import Link from "next/link";
import { imageUrl, type EditorialCollection, type ProductCard, type Storefront } from "@/lib/storefront/catalog";
import { EDITORIAL_DEFAULTS } from "@/lib/storefront/settings";
import { Magnetic } from "./motion/Magnetic";
import { PointerDrift } from "./motion/PointerDrift";
import { Parallax } from "./Parallax";

const season = (date = new Date()) => {
  const m = date.getMonth();
  const name = m <= 1 || m === 11 ? "Winter" : m <= 4 ? "Spring" : m <= 7 ? "Summer" : "Autumn";
  return `${name} ${m === 11 ? date.getFullYear() + 1 : date.getFullYear()}`;
};

/**
 * The cover of the publication: a masthead rule of facts, a headline in
 * capitals set as large as the page allows, and two photographs that sit
 * under and beside it. "In this issue" is real navigation to the collections.
 */
export function EditorialHero({ storefront, covers, available, contents }: {
  storefront: Storefront; covers: ProductCard[]; available: number; contents: EditorialCollection[];
}) {
  const hero = storefront.settings.branding.hero;
  const heading = hero.heading || EDITORIAL_DEFAULTS.heroHeading;
  const main = hero.image_path ?? covers[0]?.image ?? null;
  const second = covers[1]?.image ?? null;
  return (
    <section aria-labelledby="hero-heading" className="relative mx-auto min-h-[calc(100svh-3.5rem)] max-w-[1440px] overflow-hidden px-4 pt-4 pb-20 md:px-8">
      <ul className="label flex flex-wrap justify-between gap-x-6 gap-y-1 border-y border-ink py-2" aria-label="This edition">
        <li>{season()}</li>
        <li>{available} {available === 1 ? "piece" : "pieces"} in the archive</li>
        <li className="max-sm:hidden">{storefront.settings.branding.tagline || storefront.store.name}</li>
      </ul>

      <h1 id="hero-heading" className="display relative z-10 mt-6 text-[clamp(3.2rem,11.6vw,12.5rem)] leading-[0.8] uppercase [text-wrap:balance] md:mt-8">
        <span className="enter-rise"><span>{heading}</span></span>
      </h1>

      <div className="relative mt-[-0.45em] grid grid-cols-12 gap-4 text-[clamp(3.2rem,11.6vw,12.5rem)]">
        {main && (
          <PointerDrift depth={-10} className="col-span-10 col-start-3 md:col-span-5 md:col-start-7">
            <Link href="/shop" tabIndex={-1} aria-hidden data-cursor="Shop" className="enter-settle relative block aspect-[4/5] overflow-hidden bg-paper-raised [animation-delay:250ms] md:aspect-[5/6]">
              <Image src={imageUrl(main)} alt="" fill priority sizes="(min-width: 768px) 42vw, 84vw" className="object-cover" />
            </Link>
          </PointerDrift>
        )}
        <div className="col-span-12 flex flex-col gap-8 text-base md:col-span-5 md:col-start-1 md:row-start-1 md:pt-[0.7em]">
          {second && (
            <Parallax className="-mt-20 w-2/5 md:mt-0 md:ml-[16%] md:w-1/2">
              <PointerDrift depth={22}>
              <div className="enter-settle relative aspect-[3/4] -rotate-2 [animation-delay:450ms] overflow-hidden bg-paper-raised shadow-[0_18px_40px_-24px_rgb(42_32_24/0.6)]">
                <Image src={imageUrl(second)} alt="" fill sizes="(min-width: 768px) 20vw, 40vw" className="object-cover" />
              </div>
              </PointerDrift>
            </Parallax>
          )}
          <div className="flex flex-col items-start gap-5">
            {hero.subheading && <p className="max-w-sm text-lg">{hero.subheading}</p>}
            <Magnetic>
              <Link href="/shop" className="inline-flex min-h-14 items-center bg-ink px-9 text-lg text-paper transition-colors hover:bg-accent">
                {hero.cta_label === "Shop new arrivals" ? "Shop the drop" : hero.cta_label}
              </Link>
            </Magnetic>
          </div>
          {contents.length > 0 && (
            <nav aria-label="In this issue" className="max-w-xs border-t border-rule pt-3">
              <p className="label text-ink-soft">In this issue</p>
              <ol className="mt-1">
                {contents.map((c, i) => (
                  <li key={c.href}>
                    <Link href={c.href} className="group flex min-h-9 items-baseline justify-between gap-4 border-b border-rule">
                      <span className="nav-link">{c.name}</span>
                      <span className="label text-ink-soft tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </div>
      </div>
    </section>
  );
}
