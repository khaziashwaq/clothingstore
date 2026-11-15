import "server-only";
import { isValidOrderLink } from "@/lib/commerce/order-link";
import { transaction } from "@/lib/server/db";
import { currentStore, storeQuery } from "@/lib/server/request";
import type { Sql } from "@/lib/server/context";

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: "Waiting for payment", confirmed: "Confirmed", processing: "Being prepared", packed: "Packed",
  shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled", returned: "Returned", refunded: "Refunded",
};

export type OrderView = {
  id: string; number: number; status: string; payment_status: string; payment_method: string; created_at: Date;
  email: string; shipping_address: { name: string; line1: string; line2: string; city: string; state: string; postalCode: string; phone: string };
  subtotal: number; discount: number; shipping: number; total: number; coupon_code: string | null;
  items: { title: string; size: string; quantity: number; unit_price: number; image_path: string | null }[];
  events: { kind: string; message: string; created_at: Date }[];
  shipments: { courier: string | null; tracking_number: string | null; tracking_url: string | null; status: string }[];
};

async function load(sql: Sql, storeId: string, orderId: string): Promise<OrderView | null> {
  const [order] = await sql<Omit<OrderView, "items" | "events" | "shipments">>(
    `select id, number, status, payment_status, payment_method, created_at, email, shipping_address,
            subtotal::int, discount::int, shipping::int, total::int, coupon_code
     from orders where id = $1 and store_id = $2`,
    [orderId, storeId],
  );
  if (!order) return null;
  const [items, events, shipments] = await Promise.all([
    sql<OrderView["items"][number]>("select title, size, quantity, unit_price::int, image_path from order_items where order_id = $1", [orderId]),
    sql<OrderView["events"][number]>("select kind, message, created_at from order_events where order_id = $1 order by id", [orderId]),
    sql<OrderView["shipments"][number]>("select courier, tracking_number, tracking_url, status from shipments where order_id = $1 order by created_at", [orderId]),
  ]);
  return { ...order, items, events, shipments };
}

/**
 * The order, if this visitor may see it: the signed-in customer who placed it or
 * store staff (checked by RLS), or anyone holding the signed link from the
 * confirmation page or email.
 */
export async function viewOrder(orderId: string, token?: string): Promise<OrderView | null> {
  const store = await currentStore();
  if (!store || !/^[0-9a-f-]{36}$/i.test(orderId)) return null;
  if (isValidOrderLink(orderId, token)) {
    return transaction((tx) => load(async (text, values) => (await tx.query(text, values)).rows, store.id, orderId));
  }
  return storeQuery((sql) => load(sql, store.id, orderId));
}
