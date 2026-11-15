"use client";

import { useOptimistic, useState, useTransition } from "react";
import { toggleWishlist } from "@/lib/storefront/wishlist";

/** Save or unsave a piece. Fills at once, pops when saved; signed-out shoppers are sent to sign in. */
export function WishlistHeart({ productId, saved, back, title, variant = "overlay" }: { productId: string; saved: boolean; back: string; title: string; variant?: "overlay" | "inline" }) {
  const [optimistic, setOptimistic] = useOptimistic(saved);
  const [pop, setPop] = useState(false);
  const [, startTransition] = useTransition();
  return (
    <form
      action={(form) => {
        startTransition(async () => {
          setOptimistic(!optimistic);
          if (!optimistic) setPop(true);
          await toggleWishlist(form);
        });
      }}
      className={variant === "overlay" ? "absolute top-2 right-2 z-10" : ""}
    >
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="back" value={back} />
      <button
        type="submit"
        aria-pressed={optimistic}
        aria-label={optimistic ? `Remove ${title} from saved pieces` : `Save ${title}`}
        className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 ${variant === "overlay" ? "rounded-full bg-paper/85 backdrop-blur" : "underline-offset-4 hover:underline"}`}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden onAnimationEnd={() => setPop(false)} className={pop ? "heart-pop" : ""}>
          <path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.5 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.5 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"
            fill={optimistic ? "var(--highlight)" : "none"} stroke={optimistic ? "var(--highlight)" : "currentColor"} strokeWidth="1.6" />
        </svg>
        {variant === "inline" && <span>{optimistic ? "Saved" : "Save for later"}</span>}
      </button>
    </form>
  );
}
