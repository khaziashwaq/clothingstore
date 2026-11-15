import { toggleWishlist } from "@/lib/storefront/wishlist";

export function WishlistButton({ productId, saved, back }: { productId: string; saved: boolean; back?: string }) {
  return (
    <form action={toggleWishlist}>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="back" value={back ?? ""} />
      <button type="submit" aria-pressed={saved} className="inline-flex min-h-11 items-center gap-2 underline underline-offset-4">
        <span aria-hidden>{saved ? "♥" : "♡"}</span>
        {saved ? "Saved to your wishlist" : "Save for later"}
      </button>
    </form>
  );
}
