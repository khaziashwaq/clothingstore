import Link from "next/link";
import type { Storefront } from "@/lib/storefront/catalog";
import { EDITORIAL_DEFAULTS } from "@/lib/storefront/settings";

/** The colophon: where to go, how to reach the store, and its name set as large as the page. */
export function StoreFooter({ storefront }: { storefront: Storefront }) {
  const { store, settings } = storefront;
  const { contact, policies } = settings;
  const policyLinks = ([["shipping", "Shipping"], ["returns", "Returns"], ["privacy", "Privacy"], ["terms", "Terms of sale"]] as const).filter(([key]) => policies[key]);
  const social = ([["Instagram", contact.instagram], ["Threads", contact.threads]] as const).filter(([, href]) => href);
  const link = "nav-link inline-flex min-h-11 w-fit items-center";
  // Underground Archive: the colophon is printed black, torn along the top.
  const archive = settings.theme === "underground_archive";
  return (
    <footer className={archive ? "ua-footer mt-28 overflow-hidden text-ink" : "mt-28 overflow-hidden border-t border-ink"}>
      {archive && <div aria-hidden className="ua-rip flip" />}
      <div className={archive ? "bg-ink text-paper" : ""}>
      <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-x-6 gap-y-10 px-4 pt-12 md:grid-cols-12 md:px-8">
        <p className="display col-span-2 text-[clamp(2rem,3.4vw,3.25rem)] leading-[0.95] [text-wrap:balance] md:col-span-5">
          {archive ? "Pre-loved. Re-discovered." : settings.branding.story.heading || EDITORIAL_DEFAULTS.storyHeading}
        </p>
        <nav aria-label="Shop" className="flex flex-col md:col-span-2 md:col-start-7">
          <p className="label text-ink-soft">Shop</p>
          <Link href="/shop" className={link}>Everything</Link>
          <Link href="/categories" className={link}>Categories</Link>
          <Link href="/wishlist" className={link}>Saved pieces</Link>
          <Link href="/about" className={link}>About</Link>
        </nav>
        <nav aria-label="Help" className="flex flex-col md:col-span-2">
          <p className="label text-ink-soft">Help</p>
          <Link href="/orders/track" className={link}>Track an order</Link>
          <Link href="/account" className={link}>Your account</Link>
          {policyLinks.map(([key, label]) => <Link key={key} href={`/policies/${key}`} className={link}>{label}</Link>)}
        </nav>
        <div className="col-span-2 flex flex-col md:col-span-2">
          <p className="label text-ink-soft">{archive ? "Contact" : "Say hello"}</p>
          {contact.email && <a href={`mailto:${contact.email}`} className={link}>{contact.email}</a>}
          {social.map(([label, href]) => <a key={label} href={href} rel="noopener noreferrer" target="_blank" className={link}>{label}</a>)}
        </div>
      </div>
      <p aria-hidden className="display mt-10 -mb-[0.2em] px-2 text-center text-[clamp(4rem,23vw,24rem)] leading-[0.8] whitespace-nowrap uppercase select-none">{store.name}</p>
      <p className={`label relative border-t px-4 py-3 text-ink-soft md:px-8 ${archive ? "border-paper/25 bg-ink" : "border-ink bg-paper"}`}>© {new Date().getFullYear()} {store.name}</p>
      </div>
    </footer>
  );
}
