import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToBag } from "@/components/store/AddToBag";
import { Price } from "@/components/store/Price";
import { ProductGrid } from "@/components/store/ProductCard";
import { WishlistButton } from "@/components/store/WishlistButton";
import { getProduct, getStorefront, imageUrl, relatedProducts } from "@/lib/storefront/catalog";
import { CONDITION_LABELS } from "@/lib/storefront/filters";
import { isSaved } from "@/lib/storefront/wishlist-data";

type PageProps = { params: Promise<{ slug: string }> };

const MEASUREMENT_LABELS: Record<string, string> = {
  chest: "Chest", pitToPit: "Pit to pit", length: "Length", waist: "Waist", thighs: "Thighs", legOpening: "Leg opening", inseam: "Inseam", shoulders: "Shoulders", sleeve: "Sleeve",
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
  const [related, saved] = await Promise.all([relatedProducts(product), isSaved(product.id)]);
  const measurements = Object.entries(product.measurements);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 md:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-soft">
        <Link href="/shop" className="underline underline-offset-4">Shop</Link>
        {product.category && (
          <>
            {" / "}
            <Link href={`/shop?category=${product.category.slug}`} className="underline underline-offset-4">{product.category.name}</Link>
          </>
        )}
      </nav>

      <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
        {/* Photos stack on desktop, swipe sideways on phones. */}
        <ul className="flex snap-x snap-mandatory gap-3 overflow-x-auto lg:grid lg:grid-cols-2 lg:overflow-visible" aria-label="Photos">
          {product.images.map((image, index) => (
            <li key={image.path} className={`relative aspect-[4/5] w-[85%] shrink-0 snap-center overflow-hidden rounded-[var(--card-radius)] bg-paper-raised lg:w-auto ${index === 0 ? "lg:col-span-2" : ""}`}>
              <Image src={imageUrl(image.path)} alt={image.alt} fill priority={index === 0} sizes="(min-width: 1024px) 40vw, 85vw" className="object-cover" />
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
          <div className="flex flex-col gap-2">
            {product.brand && <p className="text-lg text-ink-soft">{product.brand}</p>}
            <h1 className="display text-4xl md:text-5xl">{product.title}</h1>
            <Price price={product.price} original={product.originalPrice} size="large" />
          </div>

          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-y border-rule py-4">
            <dt className="text-ink-soft">Condition</dt>
            <dd className="font-bold">{CONDITION_LABELS[product.condition]}</dd>
            {product.colour && (<><dt className="text-ink-soft">Colour</dt><dd>{product.colour}</dd></>)}
            {product.variants.length === 1 && (<><dt className="text-ink-soft">Size</dt><dd>{product.variants[0].size}</dd></>)}
          </dl>

          {product.defects && (
            <div className="rounded-[var(--card-radius)] border-2 border-ink p-4">
              <h2 className="font-bold">Flaws and wear</h2>
              <p className="prose-body mt-1">{product.defects}</p>
            </div>
          )}

          <AddToBag storeId={storefront.store.id} variants={product.variants} />
          <WishlistButton productId={product.id} saved={saved} back={`/products/${product.slug}`} />

          {product.description && <p className="prose-body">{product.description}</p>}

          {measurements.length > 0 && (
            <section>
              <h2 className="font-bold">Measurements, laid flat (inches)</h2>
              <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1">
                {measurements.map(([key, value]) => (
                  <div key={key} className="contents">
                    <dt className="text-ink-soft">{MEASUREMENT_LABELS[key] ?? key}</dt>
                    <dd className="tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="pt-20">
          <h2 className="display mb-8 text-4xl">You might also like</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
