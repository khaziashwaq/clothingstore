import Link from "next/link";
import type { Storefront } from "@/lib/storefront/catalog";
import { NewsletterForm } from "./NewsletterForm";

export function StoreFooter({ storefront }: { storefront: Storefront }) {
  const { store, settings } = storefront;
  const { contact, policies } = settings;
  const policyLinks = (
    [
      ["shipping", "Shipping"],
      ["returns", "Returns"],
      ["privacy", "Privacy"],
      ["terms", "Terms"],
    ] as const
  ).filter(([key]) => policies[key]);
  const social = (
    [
      ["Instagram", contact.instagram],
      ["Threads", contact.threads],
    ] as const
  ).filter(([, href]) => href);

  return (
    <footer className="mt-24 border-t border-rule">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-[2fr_1fr_1fr] md:px-8">
        <div className="flex flex-col gap-4">
          <p className="display text-4xl">{store.name}</p>
          {settings.branding.tagline && <p className="prose-body text-ink-soft">{settings.branding.tagline}</p>}
          {settings.homepage.sections.includes("newsletter") && <NewsletterForm />}
        </div>
        <nav aria-label="Store information" className="flex flex-col gap-1 text-sm">
          {policyLinks.map(([key, label]) => (
            <Link key={key} href={`/policies/${key}`} className="inline-flex min-h-11 items-center hover:underline">
              {label}
            </Link>
          ))}
          {contact.email && (
            <a href={`mailto:${contact.email}`} className="inline-flex min-h-11 items-center hover:underline">
              {contact.email}
            </a>
          )}
        </nav>
        <ul className="flex flex-col gap-1 text-sm">
          {social.map(([label, href]) => (
            <li key={label}>
              <a href={href} rel="noopener noreferrer" target="_blank" className="inline-flex min-h-11 items-center hover:underline">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <p className="mx-auto max-w-7xl px-4 pb-8 text-sm text-ink-soft md:px-8">
        © {new Date().getFullYear()} {store.name}
      </p>
    </footer>
  );
}
