import { discountPercent, formatPaise } from "@/lib/money";

export function Price({ price, original, size = "base" }: { price: number; original: number | null; size?: "base" | "large" }) {
  const off = discountPercent(price, original);
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2 ${size === "large" ? "text-2xl" : ""}`}>
      <span className="font-bold">{formatPaise(price)}</span>
      {off !== null && original !== null && (
        <>
          <s className="text-ink-soft">
            <span className="sr-only">Was </span>
            {formatPaise(original)}
          </s>
          <span className="text-sm font-bold text-accent">{off}% off</span>
        </>
      )}
    </p>
  );
}
