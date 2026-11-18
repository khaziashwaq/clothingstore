"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { AddToBag } from "@/components/store/AddToBag";
import { formatPaise } from "@/lib/money";
import { imageUrl } from "@/lib/storefront/catalog-shared";
import type { ProductDetail } from "@/lib/storefront/catalog";
import { CONDITION_LABELS } from "@/lib/storefront/filters";
import { quickView } from "@/lib/storefront/quick-view";

/** A peek at a piece without leaving the grid: photos, condition, flaws, sizes and add to bag. */
export function QuickView({ slug, title, storeId }: { slug: string; title: string; storeId: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [failed, setFailed] = useState(false);

  const request = useRef<Promise<void> | null>(null);

  // Starts as soon as the pointer or keyboard reaches the button, so the details
  // are usually here by the time it's clicked. Runs once per card.
  function load() {
    request.current ??= quickView(slug)
      .catch(() => null)
      .then((result) => { if (result) setProduct(result); else { setFailed(true); request.current = null; } });
    return request.current;
  }

  function open() {
    ref.current?.showModal();
    setFailed(false);
    void load();
  }

  return (
    <>
      <button type="button" onClick={open} onPointerEnter={load} onFocus={load} className="label min-h-11 cursor-pointer bg-paper/90 px-3 underline-offset-4 hover:underline">
        Quick view<span className="sr-only">: {title}</span>
      </button>
      <dialog ref={ref} aria-label={`Quick view: ${title}`} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
        className="quick-view m-auto max-h-[90dvh] w-[min(960px,94vw)] overflow-y-auto bg-paper p-0 text-ink backdrop:bg-ink/50">
        <div className="flex justify-end p-2">
          <button type="button" onClick={() => ref.current?.close()} className="min-h-11 px-3 underline underline-offset-4">Close</button>
        </div>
        {!product ? (
          failed ? <p className="p-6">This piece couldn't be loaded. It may have just sold.</p> : (
            <div role="status" aria-label="Loading" className="grid gap-6 p-6 md:grid-cols-2"><div className="skeleton aspect-[4/5]" /><div className="flex flex-col gap-3"><div className="skeleton h-10 w-3/4" /><div className="skeleton h-6 w-1/3" /><div className="skeleton h-24" /></div></div>
          )
        ) : (
          <div className="grid gap-6 px-6 pb-8 md:grid-cols-[1.1fr_1fr]">
            <ul className="flex snap-x snap-mandatory gap-2 overflow-x-auto" aria-label="Photos">
              {product.images.map((img) => (
                <li key={img.path} className="relative aspect-[4/5] w-full shrink-0 snap-center bg-paper-raised">
                  <Image src={imageUrl(img.path)} alt={img.alt} fill sizes="(min-width: 768px) 480px, 90vw" className="object-cover" />
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-4">
              {product.brand && <p className="label text-ink-soft">{product.brand}</p>}
              <h2 className="display text-4xl">{product.title}</h2>
              <p className="text-xl font-bold tabular-nums">{formatPaise(product.price)}</p>
              <p className="label">Condition: {CONDITION_LABELS[product.condition]}</p>
              {product.defects && <p className="border-l-2 border-highlight pl-3"><span className="font-bold">Flaws: </span>{product.defects}</p>}
              <AddToBag storeId={storeId} variants={product.variants} />
              <Link href={`/products/${product.slug}`} className="underline underline-offset-4">See full details and measurements</Link>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
