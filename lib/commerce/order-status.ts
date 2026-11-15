/** Which order status can follow which. Pure, so the rules are unit tested. */
export const ORDER_STATUSES = ["pending", "confirmed", "processing", "packed", "shipped", "delivered", "cancelled", "returned", "refunded"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending: ["cancelled"],
  confirmed: ["processing", "packed", "shipped", "cancelled"],
  processing: ["packed", "shipped", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: ["refunded"],
  returned: ["refunded"],
  refunded: [],
};

export const nextStatuses = (from: OrderStatus, paidOnline: boolean): OrderStatus[] =>
  NEXT[from].filter((to) => to !== "refunded" || paidOnline);

export const canTransition = (from: OrderStatus, to: OrderStatus, paidOnline: boolean) => nextStatuses(from, paidOnline).includes(to);
