import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStorefront } from "@/lib/storefront/catalog";
import { EDITORIAL_DEFAULTS } from "@/lib/storefront/settings";

export const metadata: Metadata = { title: "About" };

export default async function AboutPage() {
  const storefront = await getStorefront();
  if (!storefront) notFound();
  const { store, settings } = storefront;
  const heading = settings.branding.story.heading || EDITORIAL_DEFAULTS.storyHeading;
  const body = settings.branding.story.body || EDITORIAL_DEFAULTS.storyBody;
  const { contact } = settings;
  return (
    <article className="mx-auto grid max-w-[1440px] grid-cols-12 gap-6 px-4 pt-10 md:px-8">
      <p className="label col-span-12 text-ink-soft">About {store.name}</p>
      <h1 className="display col-span-12 text-[clamp(3rem,9vw,8.5rem)] leading-[0.88] [text-wrap:balance] md:col-span-10">{heading}</h1>
      <div className="col-span-12 flex flex-col gap-5 md:col-span-6 md:col-start-6">
        {/* Plain text from the store owner, kept as paragraphs. Never rendered as HTML. */}
        {body.split(/\n{2,}/).map((p, i) => <p key={i} className="prose-body text-lg whitespace-pre-line">{p}</p>)}
        <div className="mt-6 flex flex-col gap-1 border-t border-rule pt-6">
          {contact.email && <a href={`mailto:${contact.email}`} className="nav-link w-fit">{contact.email}</a>}
          {contact.instagram && <a href={contact.instagram} target="_blank" rel="noopener noreferrer" className="nav-link w-fit">Instagram</a>}
          {contact.address && <p className="text-ink-soft">{contact.address}</p>}
          <Link href="/shop" className="nav-link label mt-4 w-fit">Shop the archive</Link>
        </div>
      </div>
    </article>
  );
}
