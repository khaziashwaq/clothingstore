import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStorefront } from "@/lib/storefront/catalog";

const TITLES = { shipping: "Shipping", returns: "Returns and exchanges", privacy: "Privacy", terms: "Terms of sale" } as const;
type Key = keyof typeof TITLES;
type PageProps = { params: Promise<{ key: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { key } = await params;
  return { title: TITLES[key as Key] ?? "Policy" };
}

export default async function PolicyPage({ params }: PageProps) {
  const { key } = await params;
  const storefront = await getStorefront();
  const text = key in TITLES ? storefront?.settings.policies[key as Key] : undefined;
  if (!text) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 pt-10 md:px-8">
      <h1 className="display mb-8 text-5xl">{TITLES[key as Key]}</h1>
      {/* Plain text from the store owner, kept as paragraphs (textareas send \r\n line breaks). Never rendered as HTML. */}
      {text.split(/(?:\r?\n){2,}/).map((paragraph, i) => (
        <p key={i} className="prose-body mb-4 whitespace-pre-line">{paragraph}</p>
      ))}
    </article>
  );
}
