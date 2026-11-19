import Image from "next/image";
import Link from "next/link";
import { formatPaise } from "@/lib/money";
import { imageUrl, type ProductCard, type Storefront } from "@/lib/storefront/catalog";
import { SLEAZE_DEFAULTS } from "@/lib/storefront/settings";

/**
 * Indie Sleaze cover: the three newest pieces shot edge to edge like a strip of
 * party photos, with the headline set huge across the bottom of them. Each photo
 * is captioned with its real name and price and opens that piece. An owner's own
 * hero image replaces the strip with one full-width photograph.
 */
export function SleazeHero({ storefront, covers, available }: { storefront: Storefront; covers: ProductCard[]; available: number }) {
  const hero = storefront.settings.branding.hero;
  const heading = hero.heading || SLEAZE_DEFAULTS.heroHeading;
  const cta = hero.cta_label === "Shop new arrivals" ? "Shop new arrivals" : hero.cta_label;
  const strip = covers.filter((c) => c.image && c.available).slice(0, 3);

  return (
    <section aria-labelledby="hero-heading" className="relative">
      <div className="relative overflow-hidden bg-ink">
        {hero.image_path ? (
          <div className="relative aspect-[4/5] md:aspect-[16/8]">
            <Image src={imageUrl(hero.image_path)} alt="" fill priority sizes="100vw" className="object-cover" />
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-px md:grid-cols-3">
            {strip.map((piece, i) => (
              <li key={piece.id} className={`group relative aspect-[3/5] overflow-hidden md:aspect-[3/4] ${i === 2 ? "max-md:hidden" : ""}`}>
                <Link href={`/products/${piece.slug}`} className="block size-full">
                  <Image src={imageUrl(piece.image!)} alt="" fill priority sizes="(min-width: 768px) 33vw, 50vw"
                    className="enter-settle object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                    style={{ animationDelay: `${i * 120}ms` }} />
                  <span className="absolute top-3 left-3 z-10 flex max-w-[85%] flex-col items-start gap-1 md:top-4 md:left-4">
                    <span className="caption-italic bg-paper px-2 py-0.5 text-sm leading-snug text-ink md:text-base">{piece.title}</span>
                    <span className="bg-[var(--marigold)] px-2 py-0.5 text-xs font-semibold text-ink tabular-nums md:text-sm">{formatPaise(piece.price)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {/* Shade under the headline only, so the words read on any photograph. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(to_top,rgb(27_36_87/0.85),transparent)]" />
        <h1 id="hero-heading" className="display pointer-events-none absolute inset-x-0 bottom-0 z-10 px-3 pb-2 text-[clamp(2.7rem,8.6vw,9.5rem)] leading-[1.08] text-paper [text-wrap:balance] md:px-6 md:pb-6">
          <span className="enter-rise"><span>{heading}</span></span>
        </h1>
      </div>

      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-4 border-b border-ink px-4 py-5 md:px-8">
        <p className="max-w-xl text-lg">
          {hero.subheading || `${available} ${available === 1 ? "piece" : "pieces"} online now. Most are the only one there is.`}
        </p>
        <Link href="/shop" className="inline-flex min-h-12 items-center bg-ink px-8 font-semibold text-paper transition-colors">
          {cta}
        </Link>
      </div>
    </section>
  );
}
