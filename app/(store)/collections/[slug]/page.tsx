import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/store/ProductCard";
import { getCollection, getStorefront } from "@/lib/storefront/catalog";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const collection = (await getStorefront()) ? await getCollection((await params).slug) : null;
  return collection ? { title: collection.name, description: collection.description || undefined } : {};
}

export default async function CollectionPage({ params }: PageProps) {
  const collection = (await getStorefront()) ? await getCollection((await params).slug) : null;
  if (!collection) notFound();
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 md:px-8">
      <h1 className="display text-5xl md:text-6xl">{collection.name}</h1>
      {collection.description && <p className="prose-body mt-3 text-lg text-ink-soft">{collection.description}</p>}
      <div className="mt-10">
        {collection.items.length ? <ProductGrid products={collection.items} priorityCount={4} /> : <p>Nothing in this collection right now.</p>}
      </div>
    </div>
  );
}
