import "server-only";
import { currentCustomer } from "@/lib/commerce/customers";
import { storeQuery } from "@/lib/server/request";
import type { ProductCard } from "./catalog";

export async function isSaved(id: string): Promise<boolean> {
  const customer = await currentCustomer();
  if (!customer) return false;
  const rows = await storeQuery((sql) =>
    sql("select 1 from wishlist_items where customer_id = $1 and product_id = $2", [customer.customerId, id]),
  );
  return rows.length > 0;
}

export async function listWishlist(): Promise<ProductCard[] | null> {
  const customer = await currentCustomer();
  if (!customer) return null;
  return storeQuery((sql) =>
    sql<ProductCard>(
      `select p.id, p.slug, p.title, p.brand, p.price::int as price, p.original_price::int as "originalPrice", p.condition,
              (select i.path from product_images i where i.product_id = p.id order by i.position limit 1) as image,
              (select coalesce(array_agg(v.size), '{}') from product_variants v where v.product_id = p.id) as sizes,
              exists (select 1 from product_variants v where v.product_id = p.id and v.stock_available > 0) as available
       from wishlist_items w join products p on p.id = w.product_id
       where w.customer_id = $1 order by w.created_at desc`,
      [customer.customerId],
    ),
  );
}

/** Ids of everything the signed-in shopper has saved, so grids can fill their hearts. Empty when signed out. */
export async function savedProductIds(): Promise<string[]> {
  const customer = await currentCustomer();
  if (!customer) return [];
  const rows = await storeQuery((sql) => sql<{ product_id: string }>("select product_id from wishlist_items where customer_id = $1", [customer.customerId]));
  return rows.map((r) => r.product_id);
}
