import Image from "next/image";
import Link from "next/link";
import { discountPercent } from "@/lib/money";
import { imageUrl, type ProductCard as Card } from "@/lib/storefront/catalog";
import { CONDITION_LABELS } from "@/lib/storefront/filters";
import { Price } from "./Price";
import { QuickView } from "./QuickView";
import { WishlistHeart } from "./WishlistHeart";

type CardProps = { product: Card; storeId: string; saved: boolean; back: string; priority?: boolean; feature?: boolean };

/**
 * A product as an editorial photograph: the image leads, the second photo slips
 * in on hover, and condition is always visible, because second-hand it decides the sale.
 */
export function ProductCard({ product, storeId, saved, back, priority = false, feature = false }: CardProps) {
  const off = discountPercent(product.price, product.originalPrice);
  return (
    <article className="group relative flex h-full flex-col gap-3 transition-transform duration-300 hover:-translate-y-1 motion-reduce:hover:translate-y-0">
      <div className={`relative overflow-hidden rounded-[var(--card-radius)] bg-paper-raised ${feature ? "aspect-[4/5] lg:aspect-auto lg:flex-1" : "aspect-[3/4]"}`}>
        {product.image && (
          <Image
            src={imageUrl(product.image)}
            alt=""
            fill
            priority={priority}
            sizes={feature ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
            className={`object-cover transition duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none ${product.hoverImage ? "group-hover:opacity-0" : ""} ${product.available ? "" : "grayscale-[60%]"}`}
          />
        )}
        {product.hoverImage && (
          <Image src={imageUrl(product.hoverImage)} alt="" fill sizes={feature ? "50vw" : "25vw"} className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 motion-reduce:transition-none" />
        )}
        <div className="absolute top-2 left-2 z-10 flex flex-col items-start gap-1">
          {!product.available && <span className="label bg-sold px-2 py-0.5 text-paper">Sold</span>}
          {product.available && off !== null && <span className="label bg-highlight px-2 py-0.5 text-paper">{off}% off</span>}
        </div>
        <WishlistHeart productId={product.id} saved={saved} back={back} title={product.title} />
        {product.available && (
          <div className="absolute bottom-2 left-2 z-10 opacity-100 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100">
            <QuickView slug={product.slug} title={product.title} storeId={storeId} />
          </div>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-3">
          {product.brand ? <p className="label text-ink-soft">{product.brand}</p> : <span />}
          <p className="label text-ink-soft">{CONDITION_LABELS[product.condition]}</p>
        </div>
        <h3 className={feature ? "display text-3xl leading-tight" : "leading-snug"}>
          <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0 after:z-0">{product.title}</Link>
        </h3>
        <Price price={product.price} original={product.originalPrice} />
      </div>
    </article>
  );
}

/**
 * The discovery grid. Every ninth piece runs large, so browsing reads like a
 * lookbook rather than a spreadsheet. Order follows reading order.
 */
export function ProductGrid({ products, storeId, savedIds = [], back = "/", priorityCount = 0, editorial = true }: {
  products: Card[]; storeId: string; savedIds?: string[]; back?: string; priorityCount?: number; editorial?: boolean;
}) {
  const saved = new Set(savedIds);
  return (
    <ul className="grid grid-flow-row-dense grid-cols-2 gap-x-4 gap-y-12 lg:grid-cols-4">
      {products.map((product, index) => {
        const feature = editorial && index % 9 === 0 && products.length > 4;
        return (
          <li key={product.id} className={feature ? "col-span-2 lg:row-span-2" : ""}>
            <ProductCard product={product} storeId={storeId} saved={saved.has(product.id)} back={back} priority={index < priorityCount} feature={feature} />
          </li>
        );
      })}
    </ul>
  );
}
