import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { currentCustomer } from "@/lib/commerce/customers";
import { storeQuery } from "@/lib/server/request";
import { getStorefront } from "@/lib/storefront/catalog";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const storefront = await getStorefront();
  if (!storefront) notFound();
  const customer = await currentCustomer();
  // Signed-in shoppers start with their default saved address.
  const address = customer
    ? (await storeQuery((sql) => sql<{ name: string; phone: string; line1: string; line2: string; city: string; state: string; postal_code: string }>(
        "select name, phone, line1, line2, city, state, postal_code from customer_addresses where customer_id = $1 order by is_default desc limit 1",
        [customer.customerId],
      )))[0]
    : undefined;
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 md:px-8">
      <h1 className="display mb-8 text-5xl">Checkout</h1>
      <CheckoutForm
        storeId={storefront.store.id}
        prefill={{
          email: customer?.email,
          name: address?.name ?? customer?.name,
          phone: address?.phone,
          address: address && { line1: address.line1, line2: address.line2, city: address.city, state: address.state, postalCode: address.postal_code },
        }}
      />
    </div>
  );
}
