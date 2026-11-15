import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CartView } from "@/components/checkout/CartView";
import { getStorefront } from "@/lib/storefront/catalog";

export const metadata: Metadata = { title: "Your bag" };

export default async function CartPage() {
  const storefront = await getStorefront();
  if (!storefront) notFound();
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 md:px-8">
      <h1 className="display mb-8 text-5xl">Your bag</h1>
      <CartView storeId={storefront.store.id} />
    </div>
  );
}
