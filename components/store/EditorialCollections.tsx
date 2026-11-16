import Image from "next/image";
import Link from "next/link";
import { imageUrl, type EditorialCollection } from "@/lib/storefront/catalog";
import { Reveal } from "./Reveal";

const n = (i: number) => String(i + 1).padStart(2, "0");

/** Each collection gets its own composition, so the page reads like spreads in a lookbook. */
export function EditorialCollections({ collections }: { collections: EditorialCollection[] }) {
  if (!collections.length) return null;
  return (
    <section aria-labelledby="collections-heading" className="mx-auto max-w-[1440px] px-4 pt-24 md:px-8">
      <h2 id="collections-heading" className="display mb-16 border-b border-rule pb-4 text-[clamp(2.4rem,5vw,4.5rem)] leading-none">The thrift edit</h2>
      <div className="flex flex-col gap-24 md:gap-32">
        {collections.map((c, i) => {
          const [a, b, d] = c.images;
          const label = <p className="label text-ink-soft">Collection {n(i)}, {c.count} {c.count === 1 ? "piece" : "pieces"}</p>;
          const title = <Link href={c.href} className="display block text-[clamp(2.6rem,6vw,5.5rem)] leading-[0.92] underline-offset-[0.12em] hover:underline">{c.name}</Link>;
          const more = <Link href={c.href} className="nav-link label inline-flex min-h-11 items-center">See the collection</Link>;
          const img = (path: string | undefined, cls: string, sizes: string) =>
            path ? (
              <Link href={c.href} tabIndex={-1} aria-hidden className={`group relative block overflow-hidden bg-paper-raised ${cls}`}>
                <Image src={imageUrl(path)} alt="" fill sizes={sizes} className="object-cover transition-transform duration-700 group-hover:scale-[1.04] motion-reduce:transition-none" />
              </Link>
            ) : null;

          if (i % 3 === 0) {
            // A: large photograph left, title right, a small detail photograph tucked under.
            return (
              <Reveal key={c.href} as="article" className="grid grid-cols-12 items-end gap-4">
                <div className="col-span-12 md:col-span-6">{img(a, "aspect-[4/5]", "(min-width: 768px) 50vw, 100vw")}</div>
                <div className="col-span-12 flex flex-col gap-4 md:col-span-4 md:col-start-8">
                  {label}{title}{c.description && <p className="max-w-sm">{c.description}</p>}{more}
                  {img(b, "mt-4 aspect-square w-1/2", "20vw")}
                </div>
              </Reveal>
            );
          }
          if (i % 3 === 1) {
            // B: title set huge across a wide photograph, offset right.
            return (
              <Reveal key={c.href} as="article" className="relative">
                <div className="grid grid-cols-12 gap-4">
                  <div className="col-span-12 md:col-span-9 md:col-start-4">{img(a, "aspect-[16/10]", "(min-width: 768px) 75vw, 100vw")}</div>
                </div>
                <div className="relative z-10 -mt-[0.6em] flex flex-col gap-3 md:absolute md:bottom-8 md:left-0 md:mt-0 md:max-w-[50%]">
                  {label}<span className="bg-paper pr-4">{title}</span>{more}
                </div>
              </Reveal>
            );
          }
          // C: words first, then a strip of three pieces in different proportions.
          return (
            <Reveal key={c.href} as="article" className="flex flex-col gap-8">
              <div className="flex flex-col gap-3 md:max-w-2xl">{label}{title}{c.description && <p>{c.description}</p>}{more}</div>
              <div className="grid grid-cols-3 items-start gap-3 md:gap-6">
                {img(a, "aspect-[3/4]", "33vw")}{img(b, "mt-12 aspect-[4/5]", "33vw")}{img(d, "aspect-square", "33vw")}
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
