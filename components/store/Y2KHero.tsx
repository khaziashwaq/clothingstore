import Image from "next/image";
import Link from "next/link";
import { formatPaise } from "@/lib/money";
import { imageUrl, type EditorialCollection, type ProductCard, type Storefront } from "@/lib/storefront/catalog";
import { Y2K_DEFAULTS } from "@/lib/storefront/settings";
import { cameraDate, isNew } from "./ProductCard";
import { Magnetic } from "./motion/Magnetic";
import { PointerDrift } from "./motion/PointerDrift";
import { Parallax } from "./Parallax";

const season = (date = new Date()) => {
  const m = date.getMonth();
  return m <= 1 || m === 11 ? "Winter" : m <= 4 ? "Spring" : m <= 7 ? "Summer" : "Autumn";
};

/**
 * Y2K Archive cover: a 2003 fashion magazine. A strip of issue details, the store's
 * name in chrome as the masthead, cover lines down the left, and the newest piece
 * as the flash-lit cover shot, with a polaroid of the next one tucked over it.
 * Every number on it is live: pieces in stock, pieces listed this week.
 */
export function Y2KHero({ storefront, covers, available, contents }: {
  storefront: Storefront; covers: ProductCard[]; available: number; contents: EditorialCollection[];
}) {
  const hero = storefront.settings.branding.hero;
  const heading = hero.heading || Y2K_DEFAULTS.heroHeading;
  const cover = covers.find((c) => c.image && c.available) ?? covers[0];
  const second = covers.find((c) => c.image && c !== cover);
  const mainImage = hero.image_path ?? cover?.image ?? null;
  const fresh = covers.filter((c) => c.available && isNew(c.publishedAt)).length;
  const now = new Date();
  const cta = hero.cta_label === "Shop new arrivals" ? "Shop the drop" : hero.cta_label;

  return (
    <section aria-labelledby="hero-heading" className="relative mx-auto max-w-[1440px] overflow-x-clip px-4 pt-3 pb-16 md:px-8">
      <ul aria-label="This issue" className="label flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-y border-ink py-1.5 text-[0.8rem]">
        <li>Vol. {String(now.getFullYear() % 100).padStart(2, "0")} / {season(now)} issue</li>
        <li className="inline-flex items-center gap-2"><span aria-hidden className="status-light" />{available} {available === 1 ? "piece" : "pieces"} online now</li>
        {fresh > 0 && <li className="max-sm:hidden">{fresh} new this week</li>}
        <li className="max-md:hidden">{storefront.settings.branding.tagline || "Secondhand, first pick"}</li>
      </ul>

      {/* The masthead. Decorative: the header already names the store. */}
      <p aria-hidden className="display chrome-text enter-settle mt-2 text-center text-[clamp(3.6rem,17vw,16rem)] leading-[0.82] break-words">
        {storefront.store.name}
      </p>

      <div className="relative mt-6 grid grid-cols-12 gap-x-4 gap-y-8 md:mt-8 md:gap-x-6">
        {/* Cover lines. */}
        <div className="relative z-20 col-span-12 flex flex-col gap-6 md:col-span-5 lg:col-span-4">
          <h1 id="hero-heading" className="display text-[clamp(2.6rem,5.2vw,4.75rem)] leading-[0.86] [text-wrap:balance]">
            <span className="enter-rise"><span>{heading}</span></span>
          </h1>
          {hero.subheading && <p className="max-w-sm text-lg">{hero.subheading}</p>}
          <div className="flex flex-wrap items-center gap-4">
            <Magnetic>
              <Link href="/shop" className="chrome-tag inline-flex min-h-14 items-center gap-3 px-8 text-lg font-bold uppercase [font-stretch:115%] transition-transform hover:-rotate-2 motion-reduce:transition-none">
                {cta}
                <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </Link>
            </Magnetic>
          </div>
          {contents.length > 0 && (
            <nav aria-label="In this issue" className="max-w-xs max-md:hidden">
              <p className="label text-ink-soft">In this issue</p>
              <ol className="mt-2 flex flex-col gap-1.5">
                {contents.map((c, i) => (
                  <li key={c.href}>
                    <Link href={c.href} className="group inline-flex min-h-10 items-center gap-3">
                      <span aria-hidden className="sticker grid size-7 place-items-center rounded-full bg-[var(--pink)] text-xs transition-transform group-hover:rotate-12">{i + 1}</span>
                      <span className="font-bold uppercase [font-stretch:112%] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{c.name}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </div>

        {/* The cover shot. */}
        {mainImage && (
          <div className="relative col-span-12 md:col-span-7 lg:col-span-7 lg:col-start-6">
            <PointerDrift depth={-8}>
              <Link href={cover && !hero.image_path ? `/products/${cover.slug}` : "/shop"} data-cursor="Shop"
                aria-label={cover && !hero.image_path ? `Cover piece: ${cover.title}` : "Shop the drop"}
                className="enter-settle flash-photo group relative block aspect-[4/5] overflow-hidden rounded-[2px] bg-paper-raised ring-1 ring-ink shadow-[0_30px_60px_-30px_rgb(20_20_23/0.8)] [animation-delay:200ms] md:aspect-[5/6]">
                <Image src={imageUrl(mainImage)} alt="" fill priority sizes="(min-width: 1024px) 50vw, (min-width: 768px) 58vw, 92vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none" />
                {cover && !hero.image_path && cameraDate(cover.publishedAt) && (
                  <span aria-hidden className="date-stamp absolute right-4 bottom-[13%] z-10 text-3xl md:text-4xl">{cameraDate(cover.publishedAt)}</span>
                )}
              </Link>
            </PointerDrift>
            {cover && !hero.image_path && (
              <p className="pointer-events-none absolute top-4 -left-3 z-10 flex -rotate-3 flex-col items-start gap-2 md:-left-8">
                <span className="sticker bg-paper-raised px-3 py-1.5 text-sm">Cover piece</span>
                <span className="chrome-tag px-4 py-1 text-lg font-bold">{formatPaise(cover.price)}</span>
              </p>
            )}
            {fresh > 0 && (
              <p className="sticker absolute rotate-[-8deg] -top-6 right-4 z-10 grid size-24 place-items-center rounded-full bg-[var(--ice)] text-center text-sm md:-right-6 md:size-28">
                <span className="rotate-12 leading-tight"><span className="block text-3xl">{fresh}</span>new this week</span>
              </p>
            )}

            {/* The next piece, as a polaroid tucked over the corner. */}
            {second?.image && (
              <Parallax strength={0.1} className="absolute -bottom-10 -left-2 z-20 w-[42%] md:-bottom-14 md:-left-24 md:w-[38%]">
                <PointerDrift depth={20}>
                  <Link href={`/products/${second.slug}`} className="enter-settle block rotate-[-5deg] bg-[#fbfbfc] p-2 pb-9 shadow-[0_18px_40px_-18px_rgb(20_20_23/0.75)] ring-1 ring-ink/20 transition-transform [animation-delay:500ms] hover:rotate-0 motion-reduce:transition-none md:p-3 md:pb-12">
                    <span className="flash-photo relative block aspect-square overflow-hidden bg-paper-raised">
                      <Image src={imageUrl(second.image)} alt="" fill sizes="(min-width: 768px) 22vw, 40vw" className="object-cover" />
                    </span>
                    <span className="absolute inset-x-3 bottom-2 truncate font-[family-name:var(--font-bodoni)] text-sm italic md:bottom-3 md:text-base">{second.title}</span>
                  </Link>
                </PointerDrift>
              </Parallax>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
