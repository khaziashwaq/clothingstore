import Image from "next/image";
import Link from "next/link";
import { imageUrl, type ProductCard, type Storefront } from "@/lib/storefront/catalog";

/**
 * The first thing a shopper sees, built differently per theme:
 * a magazine cover, a cropped wordmark over a photo, or stickers on pastel blocks.
 */
export function Hero({ storefront, cover }: { storefront: Storefront; cover: ProductCard | undefined }) {
  const { store, settings } = storefront;
  const hero = settings.branding.hero;
  const heading = hero.heading || store.name;
  const image = hero.image_path ?? cover?.image ?? null;
  const cta = (
    <Link
      href="/shop"
      className="inline-flex min-h-12 items-center rounded-[var(--control-radius)] bg-ink px-6 font-bold text-paper hover:opacity-90"
    >
      {hero.cta_label}
    </Link>
  );

  if (settings.theme === "vintage_editorial") {
    const issue = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date());
    return (
      <section className="mx-auto max-w-7xl px-4 pt-8 md:px-8">
        <div className="flex items-end justify-between border-b-4 border-double border-ink pb-2 text-sm">
          <span>{issue}</span>
          <span>{settings.branding.tagline}</span>
        </div>
        <h1 className="display py-4 text-center text-[clamp(3.5rem,14vw,11rem)] italic">{heading}</h1>
        <div className="grid gap-8 border-t border-ink pt-8 md:grid-cols-[3fr_2fr]">
          {image && (
            <div className="relative aspect-[4/5] md:aspect-[5/6]">
              <Image src={imageUrl(image)} alt="" fill priority sizes="(min-width: 768px) 60vw, 100vw" className="object-cover" />
            </div>
          )}
          <div className="flex flex-col justify-end gap-6">
            {hero.subheading && <p className="prose-body text-2xl leading-snug">{hero.subheading}</p>}
            {cover && (
              <p className="prose-body text-ink-soft">
                On the cover: {cover.brand ? `${cover.brand} ` : ""}
                {cover.title}
              </p>
            )}
            {cta}
          </div>
        </div>
      </section>
    );
  }

  if (settings.theme === "playful_thrift") {
    return (
      <section className="mx-auto grid max-w-7xl gap-6 px-4 pt-10 md:grid-cols-2 md:px-8">
        <div className="flex flex-col justify-center gap-6 rounded-[var(--card-radius)] bg-[var(--lilac)] p-8 md:p-12">
          <h1 className="display text-[clamp(3rem,9vw,6.5rem)]">
            <span className="inline-block -rotate-2 rounded-[var(--card-radius)] bg-[var(--butter)] px-3">{heading}</span>
          </h1>
          {hero.subheading && <p className="prose-body text-xl">{hero.subheading}</p>}
          <div>{cta}</div>
        </div>
        {image && (
          <div className="relative aspect-square rotate-1 overflow-hidden rounded-[var(--card-radius)] bg-[var(--mint)]">
            <Image src={imageUrl(image)} alt="" fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
        )}
      </section>
    );
  }

  // Minimal streetwear: the photo, full bleed, with the name oversized and cropped at the bottom edge.
  return (
    <section className="relative isolate flex min-h-[78svh] items-end overflow-hidden bg-ink text-paper">
      {image && (
        <Image src={imageUrl(image)} alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-80" />
      )}
      <div className="w-full">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-5 px-4 pb-6 md:px-8">
          {hero.subheading && <p className="max-w-md text-lg">{hero.subheading}</p>}
          <Link href="/shop" className="inline-flex min-h-12 items-center bg-paper px-6 font-bold text-ink hover:opacity-90">
            {hero.cta_label}
          </Link>
        </div>
        <h1 className="display -mb-[0.12em] px-2 text-[clamp(4.5rem,21vw,20rem)] leading-[0.8] whitespace-nowrap">{heading}</h1>
      </div>
    </section>
  );
}
