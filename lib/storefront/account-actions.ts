"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { currentCustomer } from "@/lib/commerce/customers";
import { orderLinkToken } from "@/lib/commerce/order-link";
import { query } from "@/lib/server/db";
import { currentStore, storeQuery } from "@/lib/server/request";
import { addressFields, fieldErrors } from "@/lib/validation/fields";

export type FormState = { ok: boolean; message: string } | null;
/** A failed address save sends back what was typed, so the form can keep it. */
export type AddressState = { ok: boolean; message: string; fieldErrors?: Record<string, string>; values?: Record<string, string> } | null;

const address = z.object(addressFields);

export async function saveAddress(_: AddressState, form: FormData): Promise<AddressState> {
  const customer = await currentCustomer();
  if (!customer) redirect("/auth/sign-in?redirectTo=/account");
  const values = Object.fromEntries([...form].filter(([k, v]) => !k.startsWith("$") && typeof v === "string")) as Record<string, string>;
  const parsed = address.safeParse(values);
  if (!parsed.success) return { ok: false, message: "Check the highlighted details.", fieldErrors: fieldErrors(parsed.error), values };
  const a = parsed.data;
  // Row-level security confirms the address belongs to the signed-in shopper in this store.
  await storeQuery(async (sql, { storeId }) => {
    const existing = await sql("select 1 from customer_addresses where customer_id = $1", [customer.customerId]);
    await sql(
      `insert into customer_addresses (store_id, customer_id, name, phone, line1, line2, city, state, postal_code, is_default)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [storeId, customer.customerId, a.name, a.phone, a.line1, a.line2, a.city, a.state, a.postalCode, existing.length === 0],
    );
  });
  revalidatePath("/account");
  return { ok: true, message: "Address saved." };
}

export async function deleteAddress(form: FormData) {
  const id = z.string().uuid().safeParse(form.get("id"));
  if (!id.success || !(await currentCustomer())) return;
  await storeQuery((sql) => sql("delete from customer_addresses where id = $1", [id.data]));
  revalidatePath("/account");
}

export async function signOut() {
  await auth.signOut();
  redirect("/");
}

/** Signs out, then straight back to sign-in so a staff account can be used for the admin. */
export async function switchToStaffAccount() {
  await auth.signOut();
  redirect("/auth/sign-in?redirectTo=/admin");
}

const lookup = z.object({
  // Shoppers copy "#1002" from the confirmation page and email; accept it with or without the #.
  number: z.preprocess((v) => (typeof v === "string" ? v.trim().replace(/^#\s*/, "") : v), z.coerce.number().int().min(1).max(10_000_000)),
  email: z.string().trim().toLowerCase().email(),
});

/** Guest order lookup: order number plus the email it was placed with. */
export async function trackOrder(_: FormState, form: FormData): Promise<FormState> {
  const parsed = lookup.safeParse(Object.fromEntries(form));
  const store = await currentStore();
  if (!parsed.success || !store) return { ok: false, message: "Enter your order number and the email you ordered with." };
  const rows = await query<{ id: string }>(
    "select id from orders where store_id = $1 and number = $2 and email = $3",
    [store.id, parsed.data.number, parsed.data.email],
  );
  if (!rows[0]) return { ok: false, message: "We couldn't find an order with that number and email. Check both and try again." };
  redirect(`/orders/${rows[0].id}?t=${orderLinkToken(rows[0].id)}`);
}
