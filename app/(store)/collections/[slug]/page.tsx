import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/store/ProductCard";
import { getCollection, getStorefront } from "@/lib/storefront/catalog";
import { savedProductIds } from "@/lib/storefront/wishlist-data";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const collection = (await getStorefront()) ? await getCollection((await params).slug) : null;
  return collection ? { title: collection.name, description: collection.description || undefined } : {};
}

export default async function CollectionPage({ params }: PageProps) {
  const storefront = await getStorefront();
  const { slug } = await params;
  const collection = storefront ? await getCollection(slug) : null;
  if (!storefront || !collection) notFound();
  const saved = await savedProductIds();
  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-10 md:px-8">
      <p className="label text-ink-soft">Collection, {collection.items.length} pieces</p>
      <h1 className="display mt-2 text-[clamp(3rem,8vw,7.5rem)] leading-[0.9]">{collection.name}</h1>
      {collection.description && <p className="prose-body mt-3 text-lg text-ink-soft">{collection.description}</p>}
      <div className="mt-10">
        {collection.items.length ? <ProductGrid products={collection.items} storeId={storefront.store.id} savedIds={saved} back={`/collections/${slug}`} priorityCount={4} /> : <p>Nothing in this collection right now.</p>}
      </div>
    </div>
  );
}
