"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { currentCustomer } from "@/lib/commerce/customers";
import { storeQuery } from "@/lib/server/request";

const productId = z.string().uuid();

/** Saves or un-saves a product. Signed-out shoppers are sent to sign in first. */
export async function toggleWishlist(form: FormData) {
  const parsed = productId.safeParse(form.get("productId"));
  const back = String(form.get("back") ?? "/");
  if (!parsed.success) return;
  const customer = await currentCustomer();
  if (!customer) redirect(`/auth/sign-in?redirectTo=${encodeURIComponent(back.startsWith("/") ? back : "/")}`);

  await storeQuery(async (sql, { storeId }) => {
    const removed = await sql("delete from wishlist_items where customer_id = $1 and product_id = $2 returning 1", [customer.customerId, parsed.data]);
    if (!removed.length) {
      // RLS checks the product is in this store and the customer is the signed-in shopper.
      await sql(
        `insert into wishlist_items (store_id, customer_id, product_id)
         select $1, $2, p.id from products p where p.id = $3 and p.store_id = $1 and p.status = 'published'`,
        [storeId, customer.customerId, parsed.data],
      );
    }
  });
  revalidatePath(back);
}
