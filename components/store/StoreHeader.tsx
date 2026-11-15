import Image from "next/image";
import Link from "next/link";
import type { Storefront } from "@/lib/storefront/catalog";
import { imageUrl } from "@/lib/storefront/catalog";
import { CartLink } from "./CartLink";

export function StoreHeader({ storefront }: { storefront: Storefront }) {
  const { store, settings } = storefront;
  const logo = settings.branding.logo_path;
  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-paper/95 backdrop-blur">
      {settings.branding.promo_banner && (
        <p className="bg-accent px-4 py-2 text-center text-sm text-accent-ink">{settings.branding.promo_banner}</p>
      )}
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-2 md:px-8">
        <Link href="/" className="mr-auto flex min-h-11 items-center" aria-label={`${store.name} home`}>
          {logo ? (
            <Image src={imageUrl(logo)} alt="" width={120} height={40} className="h-8 w-auto" priority />
          ) : (
            <span className="display text-2xl">{store.name}</span>
          )}
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-sm md:gap-3">
          <Link href="/shop" className="inline-flex min-h-11 items-center px-2 hover:underline">
            Shop
          </Link>
          <Link href="/search" className="inline-flex min-h-11 items-center px-2 hover:underline max-sm:hidden">
            Search
          </Link>
          <Link href="/wishlist" className="inline-flex min-h-11 items-center px-2 hover:underline max-sm:hidden">
            Saved
          </Link>
          <Link href="/account" className="inline-flex min-h-11 items-center px-2 hover:underline">
            Account
          </Link>
          <CartLink storeId={store.id} />
        </nav>
      </div>
    </header>
  );
}
