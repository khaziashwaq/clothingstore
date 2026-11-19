import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { requireStaff } from "@/lib/admin/access";
import { getStorefront } from "@/lib/storefront/catalog";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false } };

const NAV = [
  ["/admin", "Overview"],
  ["/admin/orders", "Orders"],
  ["/admin/products", "Products"],
  ["/admin/collections", "Collections"],
  ["/admin/customers", "Customers"],
  ["/admin/coupons", "Coupons"],
  ["/admin/settings", "Store settings"],
] as const;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const staff = await requireStaff();
  // The admin takes on the store's look only where a theme has an admin variant.
  const theme = (await getStorefront())?.settings.theme;
  return (
    <div data-admin data-admin-theme={theme === "underground_archive" ? theme : undefined} className="min-h-svh md:grid md:grid-cols-[220px_1fr]">
      <aside className="admin-side border-b border-rule bg-paper-raised md:sticky md:top-0 md:h-svh md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-2 px-4 py-4">
          <p className="display text-2xl leading-none">{staff.store.name}</p>
          <Link href="/" className="text-sm text-ink-soft underline underline-offset-4">View store</Link>
        </div>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-2 pb-3 md:flex-col md:overflow-visible">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} className="nav-link inline-flex min-h-10 shrink-0 items-center px-3">
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <main id="main" className="min-w-0 px-4 py-6 md:px-8">{children}</main>
    </div>
  );
}
