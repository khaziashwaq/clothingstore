import Image from "next/image";
import Link from "next/link";
import { formatPaise } from "@/lib/money";
import { imageUrl, type ProductDetail } from "@/lib/storefront/catalog";
import { CONDITION_LABELS } from "@/lib/storefront/filters";
import { Reveal } from "./Reveal";

const MEASUREMENTS: Record<string, string> = { chest: "Chest", pitToPit: "Pit to pit", length: "Length", waist: "Waist", shoulders: "Shoulders", sleeve: "Sleeve", inseam: "Inseam" };

/**
 * One genuinely one-of-one piece, shown like a catalogued object: a large
 * plate, a detail photograph, and an archive card of its real facts laid over both.
 */
export function Spotlight({ piece }: { piece: ProductDetail }) {
  const [plate, detail] = piece.images;
  const facts: [string, string][] = [
    ...(piece.brand ? [["Maker", piece.brand] as [string, string]] : []),
    ["Size", piece.variants[0].size],
    ["Condition", CONDITION_LABELS[piece.condition]],
    ...Object.entries(piece.measurements).slice(0, 2).map(([k, v]) => [MEASUREMENTS[k] ?? k, `${v} in`] as [string, string]),
  ];
  return (
    <section aria-labelledby="spotlight-heading" className="mt-28 bg-paper-raised py-20 md:py-28">
      <div className="mx-auto grid max-w-[1440px] grid-cols-12 items-start gap-4 px-4 md:px-8">
        <Reveal className="col-span-12 md:col-span-6 md:col-start-1 md:row-start-1">
          {plate && (
            <Link href={`/products/${piece.slug}`} tabIndex={-1} aria-hidden className="group relative block aspect-[4/5] overflow-hidden bg-paper">
              <Image src={imageUrl(plate.path)} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none" />
            </Link>
          )}
        </Reveal>
        <Reveal delay={120} className="relative z-10 col-span-11 col-start-2 -mt-24 border border-ink bg-paper p-6 md:col-span-5 md:col-start-6 md:row-start-1 md:mt-24 md:p-8">
          <p className="label text-highlight">One of a kind. Only this one exists here.</p>
          <h2 id="spotlight-heading" className="display mt-3 text-[clamp(2.2rem,4vw,3.75rem)] leading-[0.95] [text-wrap:balance]">{piece.title}</h2>
          <dl className="mt-6 border-t border-ink">
            {facts.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-6 border-b border-rule py-2">
                <dt className="label text-ink-soft">{label}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
          {piece.defects && <p className="mt-4 text-sm"><span className="label text-highlight">Flaws </span>{piece.defects}</p>}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="display text-3xl tabular-nums">{formatPaise(piece.price)}</p>
            <Link href={`/products/${piece.slug}`} className="inline-flex min-h-12 items-center bg-ink px-6 text-paper transition-colors hover:bg-accent">View this piece</Link>
          </div>
        </Reveal>
        {detail && (
          <Reveal delay={200} className="col-span-5 col-start-8 -mt-10 max-md:hidden md:col-span-3 md:col-start-10 md:row-start-1 md:mt-[34rem]">
            <div className="relative aspect-[3/4] overflow-hidden bg-paper">
              <Image src={imageUrl(detail.path)} alt="" fill sizes="25vw" className="object-cover" />
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
