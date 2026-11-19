import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { switchToStaffAccount } from "@/lib/storefront/account-actions";
import { getStorefront } from "@/lib/storefront/catalog";

export const metadata: Metadata = { title: "No admin access", robots: { index: false } };

/** Where the admin sends a signed-in account that isn't on this store's staff. */
export default async function AdminAccessPage() {
  const storefront = await getStorefront();
  if (!storefront) notFound();
  const { data } = await auth.getSession();
  if (!data?.user) redirect("/auth/sign-in?redirectTo=/admin");

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-16 md:px-8">
      <h1 className="display text-4xl leading-none">This account can't open the admin</h1>
      <p className="prose-body">
        You're signed in as <strong>{data.user.email}</strong>, which isn't on the staff of {storefront.store.name}.
        Sign in with the store's owner or staff account, or ask the owner to add this one.
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <form action={switchToStaffAccount}>
          <button type="submit" className="inline-flex min-h-12 items-center bg-ink px-6 font-semibold text-paper">Sign in with another account</button>
        </form>
        <Link href="/" className="underline underline-offset-4">Back to the store</Link>
      </div>
    </div>
  );
}
