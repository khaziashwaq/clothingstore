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
      <nav aria-label="Breadcrumb" className="label mb-6 text-ink-soft">
        <Link href="/shop" className="nav-link">Shop</Link>
        {product.category && (<>{" / "}<Link href={`/shop?category=${product.category.slug}`} className="nav-link">{product.category.name}</Link></>)}
      </nav>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Phones: a swipeable strip. Desktop: an editorial mosaic, the first photo full width. */}
        <section aria-label={`${product.images.length} photos`} className="lg:col-span-7">
          <ul className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 lg:mx-0 lg:grid lg:grid-cols-2 lg:gap-3 lg:overflow-visible lg:px-0">
            {product.images.map((image, index) => (
              <li key={image.path} className={`relative w-[86%] shrink-0 snap-center overflow-hidden bg-paper-raised lg:w-auto ${index === 0 ? "aspect-[4/5] lg:col-span-2" : index % 3 === 0 ? "aspect-[4/5] lg:col-span-2 lg:aspect-[16/11]" : "aspect-[3/4]"}`}>
                <Image src={imageUrl(image.path)} alt={image.alt} fill priority={index === 0} sizes="(min-width: 1024px) 50vw, 86vw" className="object-cover" />
                <span className="label absolute bottom-2 left-2 bg-paper/85 px-2 lg:hidden" aria-hidden>{index + 1} / {product.images.length}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-col gap-6 lg:sticky lg:top-24 lg:col-span-4 lg:col-start-9 lg:self-start">
          <header className="flex flex-col gap-3">
            {product.brand && <p className="label text-ink-soft">{product.brand}</p>}
            <h1 className="display text-[clamp(2.6rem,4.5vw,4.25rem)] leading-[0.95] [text-wrap:balance]">{product.title}</h1>
            <Price price={product.price} original={product.originalPrice} size="large" />
            {oneOfOne && product.available && <p className="label text-highlight">One of one. When it's gone, it's gone.</p>}
          </header>

          <div className="border-y border-rule py-4">
            <p className="flex items-baseline justify-between gap-4"><span className="label text-ink-soft">Condition</span><span className="font-bold">{CONDITION_LABELS[product.condition]}</span></p>
            <p className="mt-1 text-sm text-ink-soft">{CONDITION_NOTES[product.condition]}</p>
            {product.colour && <p className="mt-3 flex justify-between gap-4"><span className="label text-ink-soft">Colour</span><span>{product.colour}</span></p>}
            {product.variants.length === 1 && <p className="mt-1 flex justify-between gap-4"><span className="label text-ink-soft">Size</span><span>{product.variants[0].size}</span></p>}
          </div>

          {product.defects && (
            <section aria-labelledby="flaws" className="border-l-2 border-highlight pl-4">
              <h2 id="flaws" className="label text-highlight">Flaws and wear</h2>
              <p className="mt-1">{product.defects}</p>
            </section>
          )}

          <AddToBag storeId={storefront.store.id} variants={product.variants} />
          <WishlistHeart productId={product.id} saved={saved} back={back} title={product.title} variant="inline" />

          <div className="flex flex-col divide-y divide-rule border-y border-rule">
            {product.description && (
              <details open className="group py-3">
                <summary className="label flex min-h-11 cursor-pointer list-none items-center justify-between">About this piece<span aria-hidden className="transition-transform group-open:rotate-45">+</span></summary>
                <p className="prose-body pb-2">{product.description}</p>
              </details>
            )}
            {measurements.length > 0 && (
              <details open className="group py-3">
                <summary className="label flex min-h-11 cursor-pointer list-none items-center justify-between">Measurements, laid flat<span aria-hidden className="transition-transform group-open:rotate-45">+</span></summary>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-1 pb-2">
                  {measurements.map(([key, value]) => (
                    <div key={key} className="contents"><dt className="text-ink-soft">{MEASUREMENT_LABELS[key] ?? key}</dt><dd className="tabular-nums">{value} in</dd></div>
                  ))}
                </dl>
              </details>
            )}
            <details className="group py-3">
              <summary className="label flex min-h-11 cursor-pointer list-none items-center justify-between">Shipping and returns<span aria-hidden className="transition-transform group-open:rotate-45">+</span></summary>
              <div className="flex flex-col gap-2 pb-2">
                <p className="prose-body whitespace-pre-line">{policies.shipping.split(/\n{2,}/)[0] || "Shipped within India. Delivery times are confirmed by email once your order ships."}</p>
                {policies.returns && <p className="prose-body whitespace-pre-line">{policies.returns.split(/\n{2,}/)[0]}</p>}
                <Link href="/policies/shipping" className="nav-link label w-fit">Full shipping policy</Link>
              </div>
            </details>
          </div>
        </div>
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
