/** Order totals. Pure, so every rule is unit tested. All amounts are integer paise. */
export type PricedLine = { productId: string; unitPrice: number; quantity: number };
export type Coupon = {
  kind: "percent" | "fixed";
  value: number;
  minOrder: number;
  /** When set, the discount applies only to these products. */
  productIds: string[] | null;
  startsAt: Date | null;
  expiresAt: Date | null;
  active: boolean;
  remainingUses: number | null;
};
export type ShippingRule = { flat_rate: number; free_over: number | null };

export type Totals = { subtotal: number; discount: number; shipping: number; total: number };
export type CouponProblem = "inactive" | "not_started" | "expired" | "used_up" | "minimum_not_met" | "no_eligible_items";

export const COUPON_MESSAGES: Record<CouponProblem, string> = {
  inactive: "That code isn't valid.",
  not_started: "That code isn't active yet.",
  expired: "That code has expired.",
  used_up: "That code has been fully used.",
  minimum_not_met: "Your bag doesn't reach this code's minimum order yet.",
  no_eligible_items: "That code doesn't apply to anything in your bag.",
};

export function couponProblem(coupon: Coupon, lines: PricedLine[], now: Date): CouponProblem | null {
  if (!coupon.active) return "inactive";
  if (coupon.startsAt && now < coupon.startsAt) return "not_started";
  if (coupon.expiresAt && now >= coupon.expiresAt) return "expired";
  if (coupon.remainingUses !== null && coupon.remainingUses <= 0) return "used_up";
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  if (subtotal < coupon.minOrder) return "minimum_not_met";
  if (coupon.productIds && !lines.some((l) => coupon.productIds!.includes(l.productId))) return "no_eligible_items";
  return null;
}

export function computeTotals(lines: PricedLine[], shipping: ShippingRule, coupon: Coupon | null = null, now = new Date()): Totals {
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  let discount = 0;
  if (coupon && !couponProblem(coupon, lines, now)) {
    const eligible = coupon.productIds
      ? lines.filter((l) => coupon.productIds!.includes(l.productId)).reduce((sum, l) => sum + l.unitPrice * l.quantity, 0)
      : subtotal;
    discount = coupon.kind === "percent" ? Math.floor((eligible * coupon.value) / 100) : Math.min(coupon.value, eligible);
  }
  const afterDiscount = subtotal - discount;
  const shippingCharge =
    subtotal === 0 || (shipping.free_over !== null && afterDiscount >= shipping.free_over) ? 0 : shipping.flat_rate;
  return { subtotal, discount, shipping: shippingCharge, total: afterDiscount + shippingCharge };
}
