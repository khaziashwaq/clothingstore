"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { imageUrl } from "@/lib/storefront/catalog-shared";

type Seen = { slug: string; title: string; image: string | null };
const KEY = (storeId: string) => `recently-viewed:${storeId}`;
const LIMIT = 8;

function read(storeId: string): Seen[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY(storeId)) ?? "[]");
    return Array.isArray(value) ? value.filter((v) => v && typeof v.slug === "string" && typeof v.title === "string").slice(0, LIMIT) : [];
  } catch {
    return [];
  }
}

/** Put on a product page: notes the piece in this browser only, newest first. */
export function RememberPiece({ storeId, piece }: { storeId: string; piece: Seen }) {
  useEffect(() => {
    try {
      const rest = read(storeId).filter((p) => p.slug !== piece.slug);
      localStorage.setItem(KEY(storeId), JSON.stringify([piece, ...rest].slice(0, LIMIT)));
    } catch { /* storage full or blocked: nothing to remember */ }
  }, [storeId, piece]);
  return null;
}

/**
 * The pieces this shopper looked at last, from this browser's own memory. Prices
 * are not stored (they could change); each links to the live page. Renders nothing
 * until there is something to show.
 */
export function RecentlyViewed({ storeId, exclude, className = "" }: { storeId: string; exclude?: string; className?: string }) {
  const [items, setItems] = useState<Seen[]>([]);
  useEffect(() => { setItems(read(storeId).filter((p) => p.slug !== exclude)); }, [storeId, exclude]);
  if (!items.length) return null;
  return (
    <section aria-labelledby="recent-heading" className={`mx-auto max-w-[1440px] px-4 md:px-8 ${className}`}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-3">
        <h2 id="recent-heading" className="display text-[clamp(2rem,4vw,3.25rem)]">You looked at these</h2>
        <Link href="/wishlist" className="nav-link ua-mono inline-flex min-h-11 items-center">Your saved finds</Link>
      </div>
      <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-8 md:overflow-visible md:px-0">
        {items.map((p) => (
          <li key={p.slug} className="w-32 shrink-0 snap-start md:w-auto">
            <Link href={`/products/${p.slug}`} className="group block">
              <span className="relative block aspect-[3/4] overflow-hidden bg-paper-raised">
                {p.image && <Image src={imageUrl(p.image)} alt="" fill sizes="(min-width: 768px) 12vw, 128px" className="object-cover transition-transform duration-500 group-hover:scale-[1.05] motion-reduce:transition-none" />}
              </span>
              <span className="mt-2 line-clamp-2 text-sm leading-snug group-hover:underline">{p.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
