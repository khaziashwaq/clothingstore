import Image from "next/image";
import Link from "next/link";
import { formatPaise } from "@/lib/money";
import type { Storefront } from "@/lib/storefront/catalog";
import { imageUrl } from "@/lib/storefront/catalog";
import { BagButton } from "./BagButton";
import { HeartIcon, SearchIcon, UserIcon } from "./Icons";
import { NavLinks } from "./NavLinks";

export function StoreHeader({ storefront }: { storefront: Storefront }) {
  const { store, settings } = storefront;
  const logo = settings.branding.logo_path;
  // Indie Sleaze always runs the slim bar; without the owner's own line it states the real free-shipping threshold.
  const free = settings.shipping.free_over;
  const announcement = settings.branding.promo_banner
    || (settings.theme === "indie_sleaze" && free ? `Free shipping in India on orders over ${formatPaise(free)}` : "");
  return (
    <header className="site-header sticky top-0 z-30 border-b border-rule bg-paper/92 backdrop-blur">
      {announcement && <p className="announce label bg-ink px-4 py-1.5 text-center text-paper">{announcement}</p>}
      <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_auto] items-center gap-4 px-4 py-1 md:grid-cols-[1fr_auto_1fr] md:px-8">
        <Link href="/" className="flex min-h-11 items-center justify-self-start" aria-label={`${store.name}, home`}>
          {logo ? <Image src={imageUrl(logo)} alt="" width={140} height={44} className="h-9 w-auto" priority /> : <span className="display text-3xl leading-none">{store.name}</span>}
        </Link>
        <nav aria-label="Main" className="max-md:hidden"><NavLinks /></nav>
        <div className="flex items-center justify-self-end gap-1">
          <Link href="/shop?focus=search" className="inline-flex min-h-11 items-center gap-1.5 px-2"><SearchIcon /><span className="max-lg:sr-only">Search</span></Link>
          <Link href="/wishlist" className="inline-flex min-h-11 items-center gap-1.5 px-2 max-md:hidden"><HeartIcon /><span className="max-lg:sr-only">Saved</span></Link>
          <Link href="/account" className="inline-flex min-h-11 items-center gap-1.5 px-2 max-md:hidden"><UserIcon /><span className="max-lg:sr-only">Account</span></Link>
          <BagButton storeId={store.id} />
        </div>
      </div>
    </header>
  );
}
