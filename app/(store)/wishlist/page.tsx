import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ProductGrid } from "@/components/store/ProductCard";
import { getStorefront } from "@/lib/storefront/catalog";
import { listWishlist } from "@/lib/storefront/wishlist-data";

export const metadata: Metadata = { title: "Saved pieces" };

export default async function WishlistPage() {
  const storefront = await getStorefront();
  if (!storefront) notFound();
  const items = await listWishlist();
  if (!items) redirect("/auth/sign-in?redirectTo=/wishlist");
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 md:px-8">
      <h1 className="display mb-10 text-[clamp(3rem,7vw,6rem)] leading-[0.9]">Saved pieces</h1>
      {items.length ? (
        <ProductGrid products={items} storeId={storefront.store.id} savedIds={items.map((i) => i.id)} back="/wishlist" editorial={false} />
      ) : (
        <p className="prose-body">
          Nothing saved yet. Tap “Save for later” on any piece to keep it here.{" "}
          <Link href="/shop" className="underline underline-offset-4">Browse the shop</Link>
        </p>
      )}
    </div>
  );
}
