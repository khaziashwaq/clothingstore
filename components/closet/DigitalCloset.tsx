"use client";

import { useInView } from "framer-motion";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Magnetic } from "@/components/motion/Magnetic";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { ProductDetail } from "@/components/product/ProductDetail";
import { Sheet } from "@/components/ui/Sheet";
import { closetProducts, type Product } from "@/data/products";
import { canUseWebGL } from "@/lib/3d/webgl";
import { Marquee } from "./Marquee";
import { Rail } from "./Rail";

/** Holds the scene's space while three.js loads, so the page doesn't jump. */
function RailPlaceholder() {
  return <div aria-hidden className="h-[min(78svh,760px)] w-full" />;
}

const ClosetScene = dynamic(() => import("./three/ClosetScene"), {
  ssr: false,
  loading: RailPlaceholder,
});

type Mode = "pending" | "3d" | "2d";

export function DigitalCloset() {
  const sectionRef = useRef<HTMLElement>(null);
  const near = useInView(sectionRef, { once: true, margin: "400px" });
  const [mode, setMode] = useState<Mode>("pending");

  useEffect(() => {
    setMode(canUseWebGL(() => document.createElement("canvas")) ? "3d" : "2d");
  }, []);

  // The product is kept after closing so the drawer has content as it slides out.
  const [product, setProduct] = useState<Product | null>(null);
  const [open, setOpen] = useState(false);
  const openProduct = (next: Product) => {
    setProduct(next);
    setOpen(true);
  };

  return (
    <section ref={sectionRef} id="closet" aria-labelledby="closet-title" className="relative overflow-hidden pt-20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-24 h-[70%] bg-[radial-gradient(ellipse_at_center,rgb(20_120_212/0.09),transparent_62%)]"
      />
      <div className="relative px-5 md:px-10">
        <SplitReveal id="closet-title" className="font-heading text-section text-white" lineClassName="chrome-text chrome-line">
          Digital closet
        </SplitReveal>
        <p className="mt-4 max-w-prose text-base md:text-lg">
          The latest pieces, straight off the rail. Pick one to see it up close.
        </p>
      </div>

      {mode === "2d" ? (
        <Rail products={closetProducts} onOpen={openProduct} />
      ) : mode === "3d" && near ? (
        <ClosetScene products={closetProducts} onOpen={openProduct} onContextLost={() => setMode("2d")} />
      ) : (
        <RailPlaceholder />
      )}

      <div className="relative flex justify-center pb-16">
        <Magnetic>
          <a
            href="#shop"
            className="glass mono-label flex min-h-14 items-center rounded-full px-10 font-bold text-white hover:border-glow hover:text-glow"
          >
            SEE AVAILABILITY
          </a>
        </Magnetic>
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
