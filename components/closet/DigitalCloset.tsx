"use client";

import { useState } from "react";
import { ProductDetail } from "@/components/product/ProductDetail";
import { Sheet } from "@/components/ui/Sheet";
import { closetProducts, type Product } from "@/data/products";
import { Marquee } from "./Marquee";
import { Rail } from "./Rail";

export function DigitalCloset() {
  // The product is kept after closing so the drawer has content as it slides out.
  const [product, setProduct] = useState<Product | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <section id="closet" aria-labelledby="closet-title" className="relative overflow-hidden pt-20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-24 h-[70%] bg-[radial-gradient(ellipse_at_center,rgb(20_120_212/0.22),transparent_62%)]"
      />
      <div className="relative px-5 md:px-10">
        <h2 id="closet-title" className="font-heading chrome-text text-3xl md:text-5xl">
          Digital closet
        </h2>
        <p className="mt-3 max-w-prose text-sm">
          Everything on this rail is available now. Pick a piece to see its measurements.
        </p>
      </div>

      <Rail
        products={closetProducts}
        onOpen={(next) => {
          setProduct(next);
          setOpen(true);
        }}
      />

      <div className="relative flex justify-center pb-16">
        <a
          href="#shop"
          className="glass flex min-h-12 items-center rounded-full px-8 text-sm font-bold text-white hover:border-glow hover:text-glow"
        >
          SEE AVAILABILITY
        </a>
      </div>

      <Marquee />

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        label={product ? `${product.brand} ${product.name}` : "Product details"}
      >
        {product && <ProductDetail product={product} compact />}
      </Sheet>
    </section>
  );
}
