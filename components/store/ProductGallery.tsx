"use client";

import Image from "next/image";
import { useRef, useState, ViewTransition } from "react";
import { imageUrl } from "@/lib/storefront/catalog-shared";

type Photo = { path: string; alt: string };

/**
 * A product's photographs. Phones: a swipeable strip. Desktop: a column in
 * changing widths. Any photo opens full-screen to zoom, with arrows (and arrow
 * keys) to step through the other angles.
 */
/** `stamp`: Y2K Archive burns the listing date into the first photo, camera style. */
export function ProductGallery({ productId, images, stamp }: { productId: string; images: Photo[]; stamp?: string | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const total = images.length;
  const pad = (n: number) => String(n).padStart(2, "0");
  const open = (index: number) => { setCurrent(index); setZoomed(false); dialog.current?.showModal(); };
  const step = (by: number) => { setZoomed(false); setCurrent((i) => (i + by + total) % total); };

  return (
    <section aria-label={`${total} photos`} className="lg:order-2 lg:col-span-5 lg:col-start-4">
      <ul className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-3 lg:overflow-visible lg:px-0">
        {images.map((image, index) => {
          const shape = index === 0 ? "aspect-[4/5] lg:col-span-6" : index % 4 === 1 ? "aspect-[3/4] lg:col-span-4" : index % 4 === 2 ? "aspect-[3/4] lg:col-span-2 lg:mt-16 lg:aspect-[2/3]" : index % 4 === 3 ? "aspect-[3/4] lg:col-span-3" : "aspect-[3/4] lg:col-span-3 lg:mt-10";
          const photo = (
            <button type="button" onClick={() => open(index)} data-cursor="Zoom" aria-label={`Zoom photo ${index + 1} of ${total}`}
              className={`group relative block size-full cursor-zoom-in overflow-hidden bg-paper-raised ${stamp ? "flash-photo ring-1 ring-ink/70" : ""}`}>
              <Image src={imageUrl(image.path)} alt={image.alt} fill priority={index === 0} sizes="(min-width: 1024px) 42vw, 86vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none" />
              <span className="label absolute bottom-2 left-2 z-10 bg-paper/85 px-2 tabular-nums" aria-hidden>{pad(index + 1)} / {pad(total)}</span>
              {stamp && index === 0 && <span aria-hidden className="date-stamp absolute right-3 bottom-[13%] z-10 text-2xl md:text-3xl">{stamp}</span>}
            </button>
          );
          return (
            <li key={image.path} className={`w-[86%] shrink-0 snap-center lg:w-auto ${shape}`}>
              {index === 0 ? <ViewTransition name={`piece-${productId}`}>{photo}</ViewTransition> : photo}
            </li>
          );
        })}
      </ul>

      <dialog ref={dialog} aria-label="Photo viewer" onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
        onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}
        className="quick-view m-0 h-dvh max-h-none w-screen max-w-none bg-paper p-0 text-ink">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-4 py-2">
            <p className="label tabular-nums" aria-live="polite">{pad(current + 1)} / {pad(total)}</p>
            <button type="button" onClick={() => dialog.current?.close()} className="min-h-11 cursor-pointer px-3 underline underline-offset-4">Close</button>
          </div>
          <div className={`relative flex-1 ${zoomed ? "overflow-auto" : "overflow-hidden"}`}>
            {images[current] && (
              <button type="button" onClick={() => setZoomed((z) => !z)} aria-label={zoomed ? "Zoom out" : "Zoom in"}
                className={`relative block ${zoomed ? "h-[200%] w-[200%] cursor-zoom-out max-md:h-[220%] max-md:w-[220%]" : "size-full cursor-zoom-in"}`}>
                <Image src={imageUrl(images[current].path)} alt={images[current].alt} fill sizes={zoomed ? "200vw" : "100vw"} className="object-contain" />
              </button>
            )}
          </div>
          {total > 1 && (
            <div className="flex justify-center gap-3 px-4 py-3">
              <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className="min-h-12 min-w-14 cursor-pointer border border-ink hover:bg-ink hover:text-paper">←</button>
              <button type="button" onClick={() => step(1)} aria-label="Next photo" className="min-h-12 min-w-14 cursor-pointer border border-ink hover:bg-ink hover:text-paper">→</button>
            </div>
          )}
        </div>
      </dialog>
    </section>
  );
}
