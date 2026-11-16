import Image from "next/image";
import Link from "next/link";
import { formatPaise } from "@/lib/money";
import { imageUrl, type ProductCard } from "@/lib/storefront/catalog";

/**
 * The most-saved pieces as a strip of film: numbered frames on a dark ground,
 * scrolled sideways. Frame numbers are the pieces' real rank by saves.
 */
export function ContactSheet({ pieces }: { pieces: ProductCard[] }) {
  return (
    <section aria-labelledby="sheet-heading" className="mt-28 bg-ink py-16 text-paper">
      <div className="mx-auto flex max-w-[1440px] items-end justify-between gap-4 px-4 md:px-8">
        <h2 id="sheet-heading" className="display text-[clamp(2.4rem,5vw,4.5rem)] leading-none">Most saved</h2>
        <p className="label text-paper/70">Ranked by how many people saved them</p>
      </div>
      <ul tabIndex={0} aria-label="Most saved pieces, scroll sideways" className="mt-10 flex snap-x snap-mandatory gap-px overflow-x-auto border-y border-paper/25 bg-paper/25 outline-offset-4">
        {pieces.map((piece, i) => (
          <li key={piece.id} className="group relative w-[62vw] shrink-0 snap-start bg-ink p-3 sm:w-72">
            <p className="label flex justify-between text-paper/70 tabular-nums"><span>{String(i + 1).padStart(2, "0")}</span><span>{piece.brand}</span></p>
            <div className="relative mt-2 aspect-[3/4] overflow-hidden">
              {piece.image && <Image src={imageUrl(piece.image)} alt="" fill sizes="288px" className="object-cover transition-transform duration-700 group-hover:scale-[1.04] motion-reduce:transition-none" />}
            </div>
            <h3 className="mt-3 leading-snug"><Link href={`/products/${piece.slug}`} className="after:absolute after:inset-0">{piece.title}</Link></h3>
            <p className="tabular-nums text-paper/80">{formatPaise(piece.price)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
