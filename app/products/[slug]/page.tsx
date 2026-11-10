import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/product/ProductDetail";
import { getProduct, products } from "@/data/products";

type PageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  return product ? { title: `${product.brand} ${product.name}` } : {};
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  return (
    <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-5 pt-20 pb-20 md:px-10">
      <Link href="/#shop" className="mb-4 inline-flex min-h-11 items-center text-sm underline underline-offset-4 hover:text-glow">
        Back to the shop
      </Link>
      <ProductDetail product={product} />
    </main>
  );
}
