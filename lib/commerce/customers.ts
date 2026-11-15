import { cache } from "react";
import { auth } from "@/lib/auth/server";
import { query } from "@/lib/server/db";
import { currentStore } from "@/lib/server/request";

export type SignedInCustomer = { customerId: string; userId: string; email: string; name: string } | null;

/**
 * The signed-in shopper's customer record in the current store, created on first
 * use. Runs on the owner role because it may claim a guest record placed under
 * the same email, which RLS (rightly) does not let a user do for themselves.
 * A guest record is claimed only when the user's email is verified, so nobody
 * can sign up with another person's address and see their orders.
 *
 * Returns null when signed out, or when the email belongs to an existing guest
 * record but is not yet verified.
 */
export const currentCustomer = cache(async (): Promise<SignedInCustomer> => {
  const [{ data }, store] = await Promise.all([auth.getSession(), currentStore()]);
  const user = data?.user;
  if (!user || !store) return null;
  const email = user.email.toLowerCase();
  const name = user.name ?? "";

  const existing = await query<{ id: string }>(
    "select id from customers where store_id = $1 and user_id = $2",
    [store.id, user.id],
  );
  if (existing[0]) return { customerId: existing[0].id, userId: user.id, email, name };

  const rows = await query<{ id: string }>(
    `insert into customers (store_id, user_id, email, name) values ($1, $2, $3, $4)
     on conflict (store_id, email) do update set user_id = excluded.user_id, name = coalesce(nullif(customers.name, ''), excluded.name)
       where customers.user_id is null and $5::boolean
     returning id`,
    [store.id, user.id, email, name, Boolean(user.emailVerified)],
  );
  return rows[0] ? { customerId: rows[0].id, userId: user.id, email, name } : null;
});
