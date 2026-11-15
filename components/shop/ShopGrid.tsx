"use client";

import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, products, SIZE_OPTIONS, sizeTokens } from "@/data/products";
import { SplitReveal } from "@/components/motion/SplitReveal";
import { ProductCard } from "./ProductCard";

type FilterProps = {
  legend: string;
  options: readonly string[];
  value: string | null;
  onChange: (value: string | null) => void;
};

function Filter({ legend, options, value, onChange }: FilterProps) {
  const choices: [string, string | null][] = [
    ["All", null],
    ...options.map((option): [string, string] => [option, option]),
  ];

  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="sr-only">{legend}</legend>
      {choices.map(([label, choice]) => (
        <button
          key={label}
          type="button"
          aria-pressed={value === choice}
          onClick={() => onChange(choice)}
          className={`mono-label min-h-11 min-w-11 border px-3 ${
            value === choice
              ? "border-ink bg-ink text-white"
              : "border-ink/40 text-ink hover:border-ink"
          }`}
        >
          {label}
        </button>
      ))}
    </fieldset>
  );
}

const FILTERS_KEY = "ssncee-shop-filters";

export function ShopGrid() {
  const [category, setCategory] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);

  // Filters live in the URL for sharing, and in the session for coming back from a product.
  useEffect(() => {
    const params = new URLSearchParams(
      window.location.search || sessionStorage.getItem(FILTERS_KEY) || "",
    );
    const savedCategory = params.get("category");
    const savedSize = params.get("size");
    if (savedCategory && (CATEGORIES as readonly string[]).includes(savedCategory)) {
      setCategory(savedCategory);
    }
    if (savedSize && SIZE_OPTIONS.includes(savedSize)) setSize(savedSize);
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return;
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (size) params.set("size", size);
    const query = params.toString();
    sessionStorage.setItem(FILTERS_KEY, query);
    const { pathname, hash } = window.location;
    window.history.replaceState(null, "", `${pathname}${query ? `?${query}` : ""}${hash}`);
  }, [category, size, restored]);

  const visible = useMemo(
    () =>
      products.filter(
        (product) =>
          (!category || product.category === category) &&
          (!size || sizeTokens(product.size).includes(size)),
      ),
    [category, size],
  );

  return (
    <section
      id="shop"
      aria-labelledby="shop-title"
      className="on-concrete bg-concrete px-5 py-16 text-ink md:px-10 md:py-24"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <SplitReveal id="shop-title" className="font-heading text-section">
          Shop
        </SplitReveal>
        <p className="mono-label" aria-live="polite">
          {visible.length} {visible.length === 1 ? "piece" : "pieces"}
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-2">
        <Filter legend="Category" options={CATEGORIES} value={category} onChange={setCategory} />
        <Filter legend="Size" options={SIZE_OPTIONS} value={size} onChange={setSize} />
      </div>

      {visible.length === 0 ? (
        <div className="mt-12 flex flex-col items-start gap-3">
          <p>Nothing in this category and size right now.</p>
          <button
            type="button"
            onClick={() => {
              setCategory(null);
              setSize(null);
            }}
            className="mono-label min-h-11 border border-ink px-4 font-bold hover:bg-ink hover:text-white"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 xl:grid-cols-4 2xl:grid-cols-5">
          {visible.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
