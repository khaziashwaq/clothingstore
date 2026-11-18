import Image from "next/image";
import Link from "next/link";
import { imageUrl, type EditorialCollection } from "@/lib/storefront/catalog";

/**
 * Shop by aesthetic: each collection as a small stack of its own photos. Pointing
 * at one fans the stack out so you can see what's in it before going in.
 */
export function AestheticCards({ collections }: { collections: EditorialCollection[] }) {
  if (!collections.length) return null;
  return (
    <section aria-labelledby="aesthetic-heading" className="mx-auto max-w-[1440px] px-4 pt-28 md:px-8">
      <h2 id="aesthetic-heading" className="display mb-10 border-b border-ink pb-3 text-[clamp(2.6rem,6vw,5rem)] leading-none">Shop by aesthetic</h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] lg:gap-x-8">
        {collections.map((c) => {
          const [front, ...back] = c.images;
          return (
            <li key={c.href}>
              <Link href={c.href} className="group block">
                <div aria-hidden className="relative mx-auto aspect-[4/5] w-[86%]">
                  {back.slice(0, 2).map((path, i) => (
                    <span key={path} className={`absolute inset-0 overflow-hidden bg-paper-raised shadow-[0_10px_24px_-14px_rgb(23_23_23/0.6)] transition-transform duration-500 ease-out motion-reduce:transition-none ${
                      i === 0 ? "-rotate-3 group-hover:-translate-x-[14%] group-hover:-rotate-[9deg]" : "rotate-3 group-hover:translate-x-[14%] group-hover:rotate-[9deg]"}`}>
                      <Image src={imageUrl(path)} alt="" fill sizes="(min-width: 1024px) 15vw, 40vw" className="object-cover" />
                    </span>
                  ))}
                  <span className="absolute inset-0 overflow-hidden bg-paper-raised shadow-[0_14px_30px_-16px_rgb(23_23_23/0.7)] transition-transform duration-500 ease-out group-hover:-translate-y-2 motion-reduce:transition-none">
                    {front && <Image src={imageUrl(front)} alt="" fill sizes="(min-width: 1024px) 18vw, 45vw" className="object-cover" />}
                  </span>
                </div>
                <p className="display mt-6 text-[clamp(1.8rem,3vw,2.6rem)] leading-none group-hover:underline group-hover:decoration-[var(--cherry)] group-hover:decoration-4 group-hover:underline-offset-4">{c.name}</p>
                <p className="label mt-1 text-ink-soft">{c.count} {c.count === 1 ? "piece" : "pieces"}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
