import Image from "next/image";
import Link from "next/link";
import { formatPaise } from "@/lib/money";
import type { Storefront } from "@/lib/storefront/catalog";
import { imageUrl, latestIssue } from "@/lib/storefront/catalog";
import { issueLabel, weekLabel } from "@/lib/storefront/issues";
import { BagButton } from "./BagButton";
import { HeartIcon, SearchIcon, UserIcon } from "./Icons";
import { MobileMenu } from "./MobileMenu";
import { ARCHIVE_LINKS, DEFAULT_LINKS, NavLinks } from "./NavLinks";
import { Marquee } from "./underground/Marquee";

export async function StoreHeader({ storefront }: { storefront: Storefront }) {
  const { store, settings } = storefront;
  const logo = settings.branding.logo_path;
  const archive = settings.theme === "underground_archive";
  const links = archive ? ARCHIVE_LINKS : DEFAULT_LINKS;
  const free = settings.shipping.free_over;
  const freeLine = free ? `Free shipping in India on orders over ${formatPaise(free)}` : "";

  // Underground Archive runs every true announcement it has: the owner's own line,
  // the latest issue (from real listing dates) and the free-shipping threshold.
  let announcements: string[] = [];
  if (archive) {
    const issue = await latestIssue();
    announcements = [
      settings.branding.promo_banner,
      issue ? `${issueLabel(issue.number)} is out: ${issue.count} ${issue.count === 1 ? "piece" : "pieces"} listed the week of ${weekLabel(issue.week)}` : "",
      freeLine,
    ].filter(Boolean);
  }
  // Indie Sleaze always runs the slim bar; without the owner's own line it states the real free-shipping threshold.
  const announcement = settings.branding.promo_banner || (settings.theme === "indie_sleaze" ? freeLine : "");

  return (
    <header className="site-header sticky top-0 z-30 border-b border-rule bg-paper/92 backdrop-blur">
      {archive ? <Marquee items={announcements} /> : announcement && <p className="announce label bg-ink px-4 py-1.5 text-center text-paper">{announcement}</p>}
      <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_auto] items-center gap-4 px-4 py-1 md:grid-cols-[1fr_auto_1fr] md:px-8">
        <div className="flex items-center gap-1 justify-self-start">
          <MobileMenu links={links} />
          <Link href="/" className="flex min-h-11 items-center" aria-label={`${store.name}, home`}>
            {logo ? <Image src={imageUrl(logo)} alt="" width={140} height={44} className="h-9 w-auto" priority />
              : <span className={`display leading-none ${archive ? "text-[1.9rem] tracking-[0.02em]" : "text-3xl"}`}>{store.name}</span>}
          </Link>
        </div>
        <nav aria-label="Main" className="max-md:hidden"><NavLinks links={links} /></nav>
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
