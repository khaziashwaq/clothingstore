import Image from "next/image";
import Link from "next/link";
import { CONDITION_LABELS } from "@/lib/storefront/filters";
import { imageUrl, type ProductCard as Card } from "@/lib/storefront/catalog";
import { Price } from "./Price";

/** The product photo leads; condition is always visible, because for second-hand it decides the sale. */
export function ProductCard({ product, priority = false }: { product: Card; priority?: boolean }) {
  return (
    <article className="group relative flex flex-col gap-3">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--card-radius)] bg-paper-raised">
        {product.image ? (
          <Image
            src={imageUrl(product.image)}
            alt=""
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            priority={priority}
            className={`object-cover transition-transform duration-500 group-hover:scale-[1.03] ${product.available ? "" : "opacity-55 grayscale"}`}
          />
        ) : null}
        {!product.available && (
          <span className="absolute top-3 left-3 rounded-[var(--control-radius)] bg-sold px-2.5 py-1 text-xs font-bold text-white">
            Sold
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1">
        {product.brand && <p className="text-sm text-ink-soft">{product.brand}</p>}
        <h3 className="leading-snug">
          {/* The whole card is the link, via the stretched ::after. */}
          <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0">
            {product.title}
          </Link>
        </h3>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <Price price={product.price} original={product.originalPrice} />
          <span className="text-sm text-ink-soft">{CONDITION_LABELS[product.condition]}</span>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, priorityCount = 0 }: { products: Card[]; priorityCount?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((product, index) => (
        <li key={product.id}>
          <ProductCard product={product} priority={index < priorityCount} />
        </li>
      ))}
    </ul>
  );
}
