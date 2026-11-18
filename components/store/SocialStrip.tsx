import Image from "next/image";
import Link from "next/link";
import { imageUrl, type ProductCard } from "@/lib/storefront/catalog";

/** "@name" from an Instagram profile URL. */
const handle = (url: string) => {
  const name = new URL(url).pathname.split("/").filter(Boolean)[0];
  return name ? `@${name}` : "Instagram";
};

/**
 * Social discovery: a square strip of the store's own photographs, each opening
 * its piece, with the way to follow along. Shown only when the store has an
 * Instagram profile; the photos are listings, never presented as posts.
 */
export function SocialStrip({ instagram, pieces }: { instagram: string; pieces: ProductCard[] }) {
  const photos = pieces.filter((p) => p.image).slice(0, 6);
  if (photos.length < 3) return null;
  const name = handle(instagram);
  return (
    <section aria-labelledby="social-heading" className="mx-auto max-w-[1440px] px-4 pt-28 md:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h2 id="social-heading" className="display text-[clamp(2.6rem,6vw,5rem)] leading-none">See it first on {name}</h2>
        <a href={instagram} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center border-2 border-ink px-6 font-semibold transition-colors hover:bg-ink hover:text-paper">
          Follow {name}<span className="sr-only"> on Instagram (opens in a new tab)</span>
        </a>
      </div>
      <ul className="grid grid-cols-3 gap-1 md:grid-cols-6">
        {photos.map((p) => (
          <li key={p.id}>
            <Link href={`/products/${p.slug}`} className="group relative block aspect-square overflow-hidden bg-paper-raised">
              <Image src={imageUrl(p.image!)} alt={p.title} fill sizes="(min-width: 768px) 16vw, 33vw" className="object-cover transition duration-500 group-hover:scale-105 group-hover:brightness-75 motion-reduce:transition-none" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
