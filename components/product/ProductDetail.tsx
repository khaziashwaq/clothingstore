"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ProductFrame } from "@/components/ProductFrame";
import { useBag } from "@/components/providers/BagProvider";
import type { Measurements, Product } from "@/data/products";
import { BLUR_DATA_URL, formatPrice, site } from "@/lib/site";

const MEASUREMENT_LABELS: [keyof Measurements, string][] = [
  ["pitToPit", "Pit to Pit"],
  ["chest", "Chest"],
  ["length", "Length"],
  ["waist", "Waist"],
  ["thighs", "Thighs"],
  ["legOpening", "Leg Opening"],
];

export function ProductDetail({
  product,
  compact = false,
}: {
  product: Product;
  compact?: boolean;
}) {
  const Title = compact ? "h2" : "h1";

  return (
    <article
      className={
        compact
          ? "flex flex-col gap-6 px-5 pb-10 md:px-8"
          : "grid gap-8 md:grid-cols-2 md:gap-14"
      }
    >
      <Gallery key={product.id} product={product} compact={compact} />

      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-2">
          <p className="mono-label">{product.brand}</p>
          <Title className="font-title text-4xl text-white md:text-5xl">{product.name}</Title>
          {!product.sold && <p className="font-mono text-xl text-white tabular-nums">{formatPrice(product.price)}</p>}
        </header>

        <dl className="grid grid-cols-2 gap-4 border-y border-white/10 py-4 text-sm">
          <div>
            <dt className="mono-label text-concrete-dim">Size</dt>
            <dd className="text-white">{product.size}</dd>
          </div>
          <div>
            <dt className="mono-label text-concrete-dim">Fit</dt>
            <dd className="text-white">{product.fit ?? "Ask in DM"}</dd>
          </div>
        </dl>

        <MeasurementsTable measurements={product.measurements} />

        {product.notes && <p className="text-sm text-white">{product.notes}</p>}

        <PurchaseActions product={product} />

        <p className="mono-label text-concrete-dim">PRE-OWNED — condition as shown in pictures.</p>

        {compact && (
          <Link
            href={`/products/${product.id}`}
            className="inline-flex min-h-11 items-center text-sm underline underline-offset-4 hover:text-glow"
          >
            Open the full product page
          </Link>
        )}
      </div>
    </article>
  );
}

function Gallery({ product, compact }: { product: Product; compact: boolean }) {
  const [selected, setSelected] = useState(0);
  const title = `${product.brand} ${product.name}`;

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[4/5] bg-concrete">
        <Image
          src={product.images[selected]}
          alt={`${title}, photo ${selected + 1} of ${product.images.length}`}
          fill
          preload={!compact}
          fetchPriority={compact ? "auto" : "high"}
          sizes={compact ? "(min-width: 544px) 480px, 100vw" : "(min-width: 768px) 50vw, 100vw"}
          placeholder="blur"
          blurDataURL={BLUR_DATA_URL}
          className={`object-cover ${product.sold ? "grayscale" : ""}`}
        />
        {!product.framed && <ProductFrame />}
      </div>

      {product.images.length > 1 && (
        <ul className="flex gap-2">
          {product.images.map((src, index) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setSelected(index)}
                aria-label={`Show photo ${index + 1}`}
                aria-current={selected === index || undefined}
                className={`relative block h-20 w-16 bg-concrete ${
                  selected === index ? "outline-2 outline-glow" : "opacity-70 hover:opacity-100"
                }`}
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="64px"
                  loading={compact ? "lazy" : "eager"}
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MeasurementsTable({ measurements }: { measurements: Measurements }) {
  const rows = MEASUREMENT_LABELS.flatMap(([key, label]) => {
    const value = measurements[key];
    return value === undefined ? [] : [{ label, value }];
  });

  if (rows.length === 0) {
    return <p className="text-sm">Measurements aren’t listed for this piece. Ask in DM.</p>;
  }

  return (
    <table className="w-full text-sm">
      <caption className="mono-label pb-2 text-left text-concrete-dim">Measurements</caption>
      <tbody>
        {rows.map(({ label, value }) => (
          <tr key={label} className="border-t border-white/10">
            <th scope="row" className="py-2 text-left font-normal">
              {label}
            </th>
            <td className="py-2 text-right font-mono text-white tabular-nums">{value}&Prime;</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PurchaseActions({ product }: { product: Product }) {
  const { has, add, open } = useBag();

  if (product.sold) {
    return (
      <p className="font-title text-3xl text-stamp">
        Sold{product.soldVia && <span className="mono-label block font-normal text-concrete">via {product.soldVia}</span>}
      </p>
    );
  }

  const inBag = has(product.id);

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <a
        href={site.dm}
        target="_blank"
        rel="noreferrer"
        className="mono-label flex min-h-14 flex-1 items-center justify-center bg-glow px-6 font-bold text-ink hover:bg-white"
      >
        DM TO COP
      </a>
      {product.price !== null && (
        <button
          type="button"
          onClick={() => {
            if (!inBag) add(product.id);
            open();
          }}
          className="mono-label min-h-14 flex-1 border border-white/25 px-6 font-bold text-white hover:border-glow hover:text-glow"
        >
          {inBag ? "View bag" : "Add to Bag"}
        </button>
      )}
    </div>
  );
}
