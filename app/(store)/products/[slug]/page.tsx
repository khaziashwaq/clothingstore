import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToBag } from "@/components/store/AddToBag";
import { Price } from "@/components/store/Price";
import { ProductGallery } from "@/components/store/ProductGallery";
import { archiveRef, cameraDate } from "@/components/store/ProductCard";
import { RecentlyViewed, RememberPiece } from "@/components/store/underground/RecentlyViewed";
import { SpinBadge } from "@/components/store/SpinBadge";
import { formatPaise, discountPercent } from "@/lib/money";
import { ProductGrid } from "@/components/store/ProductCard";
import { Reveal } from "@/components/store/Reveal";
import { WishlistHeart } from "@/components/store/WishlistHeart";
import { getProduct, getStorefront, imageUrl, relatedProducts } from "@/lib/storefront/catalog";
import { CONDITION_LABELS, CONDITIONS } from "@/lib/storefront/filters";
import { savedProductIds } from "@/lib/storefront/wishlist-data";

type PageProps = { params: Promise<{ slug: string }> };

const MEASUREMENT_LABELS: Record<string, string> = {
  chest: "Chest", pitToPit: "Pit to pit", length: "Length", waist: "Waist", thighs: "Thighs", legOpening: "Leg opening", inseam: "Inseam", shoulders: "Shoulders", sleeve: "Sleeve",
};

const CONDITION_NOTES: Record<string, string> = {
  new_with_tags: "Never worn, original tags attached.",
  like_new: "Worn once or twice, no visible wear.",
  excellent: "Gently worn, no notable flaws.",
  good: "Worn and loved, with light signs of wear.",
  fair: "Visible wear. Read the flaws below before buying.",
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  return {
    title: [product.brand, product.title].filter(Boolean).join(" "),
    description: product.description.slice(0, 160) || undefined,
    openGraph: product.image ? { images: [imageUrl(product.image)] } : undefined,
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  // Everything the page needs, fetched at once rather than one after another.
  const storefront = await getStorefront(); // cached between requests: no wait
  if (!storefront) notFound();
  const [product, related, savedIds] = await Promise.all([getProduct(slug), relatedProducts(slug, 4), savedProductIds()]);
  if (!product) notFound();
  const saved = savedIds.includes(product.id);
  const measurements = Object.entries(product.measurements);
  const back = `/products/${product.slug}`;
  const oneOfOne = product.variants.length === 1 && product.totalUnits === 1;
  const policies = storefront.settings.policies;
  const y2k = storefront.settings.theme === "y2k_archive";
  const sleaze = storefront.settings.theme === "indie_sleaze";
  const archive = storefront.settings.theme === "underground_archive";
  const off = discountPercent(product.price, product.originalPrice);

  return (
    <article className="mx-auto max-w-[1440px] px-4 pt-6 md:px-8">
      <nav aria-label="Breadcrumb" className="label mb-4 text-ink-soft">
        <Link href="/shop" className="nav-link">Shop</Link>
        {product.category && (<>{" / "}<Link href={`/shop?category=${product.category.slug}`} className="nav-link">{product.category.name}</Link></>)}
      </nav>

      {/* The title runs across the page and the first plate tucks up under it. */}
      <header className="relative z-10 border-t border-ink pt-4">
        {archive ? (
          <ul aria-label="Archive record" className="ua-mono flex flex-wrap gap-x-5 gap-y-1 text-ink-soft">
            <li className="text-ink">{archiveRef(product.id)}</li>
            {product.category && <li>{product.category.name}</li>}
            {product.brand && <li>{product.brand}</li>}
            <li className={product.available ? (oneOfOne ? "font-semibold text-[var(--rust)]" : "") : "font-semibold text-ink"}>
              {product.available ? (oneOfOne ? "One of one" : `${product.totalUnits} available`) : "Sold"}
            </li>
          </ul>
        ) : (
          <div className="label flex flex-wrap justify-between gap-x-6 text-ink-soft">
            <span>{product.brand ?? storefront.store.name}</span>
            <span>{product.available ? (oneOfOne ? "One of one" : "Available") : "Sold"}</span>
          </div>
        )}
        <h1 className={`display mt-2 [text-wrap:balance] ${y2k ? "leading-[0.85] text-[clamp(2.2rem,5.6vw,5.75rem)] lg:max-w-[18ch]" : sleaze ? "text-[clamp(2.3rem,5.2vw,5.25rem)] leading-[1] lg:max-w-[22ch]" : archive ? "leading-[0.9] text-[clamp(2.6rem,6vw,6rem)] lg:max-w-[18ch]" : "leading-[0.85] text-[clamp(2.8rem,8.5vw,9rem)] lg:max-w-[14ch]"}`}>{product.title}</h1>
      </header>

      <div className={`mt-6 grid gap-x-6 gap-y-10 lg:grid-cols-12 ${sleaze || archive ? "lg:mt-8" : "lg:mt-[-2.5rem]"}`}>
        <ProductGallery productId={product.id} images={product.images} stamp={y2k ? cameraDate(product.publishedAt) : null} />

        {/* Buying. */}
        <div className="flex flex-col gap-6 lg:sticky lg:top-24 lg:order-3 lg:col-span-4 lg:self-start lg:pt-16">
          {y2k ? (
            <div className="flex items-center justify-between gap-4">
              <p className="chrome-tag inline-flex w-fit -rotate-2 items-baseline gap-2 px-5 py-1.5 text-2xl font-bold">
                {formatPaise(product.price)}
                {off !== null && product.originalPrice !== null && <s className="text-base font-normal text-ink-soft"><span className="sr-only">Was </span>{formatPaise(product.originalPrice)}</s>}
              </p>
              <SpinBadge text={[CONDITION_LABELS[product.condition], product.variants.length === 1 ? product.variants[0].size : `${product.variants.length} sizes`, product.brand ?? storefront.store.name].join(" \u2022 ")}
                center={oneOfOne ? "1 of 1" : off !== null ? `-${off}%` : "Found"} />
            </div>
          ) : <Price price={product.price} original={product.originalPrice} size="large" />}
          {oneOfOne && product.available && <p className="label text-highlight">One of one. When it's gone, it's gone.</p>}
          {product.variants.length === 1 && <p className="flex justify-between gap-4 border-y border-rule py-3"><span className="label text-ink-soft">Size</span><span>{product.variants[0].size}</span></p>}
          <AddToBag storeId={storefront.store.id} variants={product.variants} />
          <WishlistHeart productId={product.id} saved={saved} back={back} title={product.title} variant="inline" />
          {product.description && <p className={sleaze || archive ? "prose-body" : "prose-body first-letter:float-left first-letter:pr-2 first-letter:font-[family-name:var(--display)] first-letter:text-6xl first-letter:leading-[0.8]"}>{product.description}</p>}
          <details className="group border-y border-rule py-1">
            <summary className="label flex min-h-11 cursor-pointer list-none items-center justify-between">Shipping and returns<span aria-hidden className="transition-transform group-open:rotate-45">+</span></summary>
            <div className="flex flex-col gap-2 pb-3">
              <p className="prose-body whitespace-pre-line">{policies.shipping.split(/(?:\r?\n){2,}/)[0] || "Shipped within India. Delivery times are confirmed by email once your order ships."}</p>
              {policies.returns && <p className="prose-body whitespace-pre-line">{policies.returns.split(/(?:\r?\n){2,}/)[0]}</p>}
              {policies.shipping && <Link href="/policies/shipping" className="nav-link label w-fit">Full shipping policy</Link>}
            </div>
          </details>
        </div>

        {/* The archive card: what this piece is, measured and described as found. */}
        <aside aria-label="Details" className="flex flex-col gap-6 lg:sticky lg:top-24 lg:order-1 lg:col-span-3 lg:self-start lg:pt-16">
          <div>
            <p className="label text-ink-soft">Condition</p>
            <p className="display text-3xl">{CONDITION_LABELS[product.condition]}</p>
            <p className="mt-1 text-sm text-ink-soft">{CONDITION_NOTES[product.condition]}</p>
            {archive && (
              // The grading scale, worst to best, so a grade means something next to its neighbours.
              <div className="mt-3">
                <ol aria-label="Condition scale, from fair to new with tags" className="grid grid-cols-5 gap-1">
                  {[...CONDITIONS].reverse().map((c, i) => {
                    const filled = i <= CONDITIONS.length - 1 - CONDITIONS.indexOf(product.condition);
                    return (
                      <li key={c} aria-current={c === product.condition ? "true" : undefined}>
                        <span aria-hidden className={`block h-2 ${filled ? "bg-ink" : "bg-rule"}`} />
                        <span className="sr-only">{CONDITION_LABELS[c]}</span>
                      </li>
                    );
                  })}
                </ol>
                <p aria-hidden className="ua-mono mt-1.5 flex justify-between text-[0.625rem] text-ink-soft"><span>Fair</span><span>New with tags</span></p>
              </div>
            )}
          </div>
          {archive && !product.defects && <p className="ua-mono text-ink-soft">No flaws recorded</p>}
          {product.defects && (
            <section aria-labelledby="flaws" className="border-l-2 border-highlight pl-4">
              <h2 id="flaws" className="label text-highlight">Flaws and wear</h2>
              <p className="mt-1">{product.defects}</p>
            </section>
          )}
          {(measurements.length > 0 || product.colour) && (
            <dl className="border-t border-ink">
              {product.colour && <div className="flex justify-between gap-4 border-b border-rule py-2"><dt className="label text-ink-soft">Colour</dt><dd>{product.colour}</dd></div>}
              {measurements.map(([key, value]) => (
                <div key={key} className="flex justify-between gap-4 border-b border-rule py-2"><dt className="label text-ink-soft">{MEASUREMENT_LABELS[key] ?? key}</dt><dd className="tabular-nums">{value} in</dd></div>
              ))}
            </dl>
          )}
          {measurements.length > 0 && <p className="text-sm text-ink-soft">Measured flat, in inches. Compare with something you own.</p>}
        </aside>
      </div>

      <RememberPiece storeId={storefront.store.id} piece={{ slug: product.slug, title: product.title, image: product.image }} />
      {related.length > 0 && (
        <section aria-labelledby="related" className="pt-28">
          <Reveal className="mb-10 border-b border-rule pb-4"><h2 id="related" className="display text-[clamp(2.4rem,5vw,4.5rem)] leading-none">Related discoveries</h2></Reveal>
          <ProductGrid products={related} storeId={storefront.store.id} savedIds={savedIds} back={back} editorial={false} />
        </section>
      )}
      {archive && <RecentlyViewed storeId={storefront.store.id} exclude={product.slug} className="!px-0 pt-24" />}
    </article>
  );
}
