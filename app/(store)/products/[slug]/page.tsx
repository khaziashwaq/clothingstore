import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToBag } from "@/components/store/AddToBag";
import { Price } from "@/components/store/Price";
import { ProductGrid } from "@/components/store/ProductCard";
import { Reveal } from "@/components/store/Reveal";
import { WishlistHeart } from "@/components/store/WishlistHeart";
import { getProduct, getStorefront, imageUrl, relatedProducts } from "@/lib/storefront/catalog";
import { CONDITION_LABELS } from "@/lib/storefront/filters";
import { isSaved, savedProductIds } from "@/lib/storefront/wishlist-data";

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
  const storefront = await getStorefront();
  const product = storefront ? await getProduct((await params).slug) : null;
  if (!storefront || !product) notFound();
  const [related, saved, savedIds] = await Promise.all([relatedProducts(product, 4), isSaved(product.id), savedProductIds()]);
  const measurements = Object.entries(product.measurements);
  const back = `/products/${product.slug}`;
  const oneOfOne = product.variants.length === 1 && product.totalUnits === 1;
  const policies = storefront.settings.policies;

  return (
    <article className="mx-auto max-w-[1440px] px-4 pt-6 md:px-8">
      <nav aria-label="Breadcrumb" className="label mb-4 text-ink-soft">
        <Link href="/shop" className="nav-link">Shop</Link>
        {product.category && (<>{" / "}<Link href={`/shop?category=${product.category.slug}`} className="nav-link">{product.category.name}</Link></>)}
      </nav>

      {/* The title runs across the page and the first plate tucks up under it. */}
      <header className="relative z-10 border-t border-ink pt-4">
        <div className="label flex flex-wrap justify-between gap-x-6 text-ink-soft">
          <span>{product.brand ?? storefront.store.name}</span>
          <span>{product.available ? (oneOfOne ? "One of one" : "Available") : "Sold"}</span>
        </div>
        <h1 className="display mt-2 text-[clamp(2.8rem,8.5vw,9rem)] leading-[0.85] [text-wrap:balance] lg:max-w-[14ch]">{product.title}</h1>
      </header>

      <div className="mt-6 grid gap-x-6 gap-y-10 lg:mt-[-2.5rem] lg:grid-cols-12">
        {/* Plates. Phones: a swipeable strip. Desktop: a column of photographs in changing widths. */}
        <section aria-label={`${product.images.length} photos`} className="lg:order-2 lg:col-span-5 lg:col-start-4">
          <ul className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-3 lg:overflow-visible lg:px-0">
            {product.images.map((image, index) => {
              const shape = index === 0 ? "aspect-[4/5] lg:col-span-6" : index % 4 === 1 ? "aspect-[3/4] lg:col-span-4" : index % 4 === 2 ? "aspect-[3/4] lg:col-span-2 lg:mt-16 lg:aspect-[2/3]" : index % 4 === 3 ? "aspect-[3/4] lg:col-span-3" : "aspect-[3/4] lg:col-span-3 lg:mt-10";
              return (
                <li key={image.path} className={`relative w-[86%] shrink-0 snap-center overflow-hidden bg-paper-raised lg:w-auto ${shape}`}>
                  <Image src={imageUrl(image.path)} alt={image.alt} fill priority={index === 0} sizes="(min-width: 1024px) 42vw, 86vw" className="object-cover" />
                  <span className="label absolute bottom-2 left-2 bg-paper/85 px-2 tabular-nums" aria-hidden>{String(index + 1).padStart(2, "0")} / {String(product.images.length).padStart(2, "0")}</span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Buying. */}
        <div className="flex flex-col gap-6 lg:sticky lg:top-24 lg:order-3 lg:col-span-4 lg:self-start lg:pt-16">
          <Price price={product.price} original={product.originalPrice} size="large" />
          {oneOfOne && product.available && <p className="label text-highlight">One of one. When it's gone, it's gone.</p>}
          {product.variants.length === 1 && <p className="flex justify-between gap-4 border-y border-rule py-3"><span className="label text-ink-soft">Size</span><span>{product.variants[0].size}</span></p>}
          <AddToBag storeId={storefront.store.id} variants={product.variants} />
          <WishlistHeart productId={product.id} saved={saved} back={back} title={product.title} variant="inline" />
          {product.description && <p className="prose-body first-letter:float-left first-letter:pr-2 first-letter:font-[family-name:var(--display)] first-letter:text-6xl first-letter:leading-[0.8]">{product.description}</p>}
          <details className="group border-y border-rule py-1">
            <summary className="label flex min-h-11 cursor-pointer list-none items-center justify-between">Shipping and returns<span aria-hidden className="transition-transform group-open:rotate-45">+</span></summary>
            <div className="flex flex-col gap-2 pb-3">
              <p className="prose-body whitespace-pre-line">{policies.shipping.split(/\n{2,}/)[0] || "Shipped within India. Delivery times are confirmed by email once your order ships."}</p>
              {policies.returns && <p className="prose-body whitespace-pre-line">{policies.returns.split(/\n{2,}/)[0]}</p>}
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
          </div>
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

      {related.length > 0 && (
        <section aria-labelledby="related" className="pt-28">
          <Reveal className="mb-10 border-b border-rule pb-4"><h2 id="related" className="display text-[clamp(2.4rem,5vw,4.5rem)] leading-none">Related discoveries</h2></Reveal>
          <ProductGrid products={related} storeId={storefront.store.id} savedIds={savedIds} back={back} editorial={false} />
        </section>
      )}
    </article>
  );
}
