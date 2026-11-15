import Image from "next/image";
import Link from "next/link";
import { ProductFrame } from "@/components/ProductFrame";
import type { Product } from "@/data/products";
import { BLUR_DATA_URL, formatPrice } from "@/lib/site";

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/products/${product.id}`} data-cursor="view" className="group block">
      <div className="img-reveal relative aspect-[4/5] overflow-hidden bg-concrete">
        <Image
          src={product.images[0]}
          alt={`${product.brand} ${product.name}`}
          fill
          sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
          placeholder="blur"
          blurDataURL={BLUR_DATA_URL}
          className={`object-cover ${
            product.sold ? "opacity-60 grayscale" : ""
          }`}
        />
        {!product.sold && product.images[1] && (
          <Image
            src={product.images[1]}
            alt=""
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
            className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />
        )}
        {!product.framed && <ProductFrame />}
        {product.sold && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
            <span className="font-heading -rotate-12 border-[3px] border-stamp px-3 py-1.5 text-lg text-stamp md:text-2xl">
              Sold
            </span>
            {product.soldVia && (
              <span className="mono-label bg-ink px-2 py-0.5 text-white">
                via {product.soldVia}
              </span>
            )}
          </div>
        )}
      </div>
      <div className="mt-3 flex items-start justify-between gap-3 text-sm text-ink md:text-base">
        <div>
          <p className="font-subhead font-semibold">{product.brand}</p>
          <p>{product.name}</p>
          <p className="mono-label mt-1 text-ink-soft">{product.size}</p>
        </div>
        <p className="mono-label shrink-0 font-bold tabular-nums">
          {product.sold ? "Sold" : formatPrice(product.price)}
        </p>
      </div>
    </Link>
  );
}
