import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { withContext, type Sql } from "@/lib/server/context";
import { currentStore, currentUserId, type Store } from "@/lib/server/request";

export type StaffContext = { store: Store; userId: string; role: "owner" | "staff" | "platform_admin" };

/**
 * The signed-in member of this store's staff, or a redirect. Every admin page
 * and action starts here; their queries then also run under row-level security,
 * so a missed check still cannot reach another store's data.
 */
export const requireStaff = cache(async (): Promise<StaffContext> => {
  const store = await currentStore();
  if (!store) notFound();
  const userId = await currentUserId();
  if (!userId) redirect("/auth/sign-in?redirectTo=/admin");
  const [row] = await withContext({ storeId: store.id, userId }, (sql) =>
    sql<{ role: string | null; admin: boolean }>(
      "select (select role from store_members where store_id = $1 and user_id = $2) as role, app.is_platform_admin() as admin",
      [store.id, userId],
    ),
  );
  // Signed in, but not on this store's staff: say so rather than a bare 404.
  if (!row.role && !row.admin) redirect("/account/admin-access");
  return { store, userId, role: (row.role ?? "platform_admin") as StaffContext["role"] };
});

export async function requireOwner(): Promise<StaffContext> {
  const staff = await requireStaff();
  if (staff.role === "staff") notFound();
  return staff;
}

/** Runs queries as this staff member, under row-level security. */
export async function adminQuery<T>(work: (sql: Sql, staff: StaffContext) => Promise<T>): Promise<T> {
  const staff = await requireStaff();
  return withContext({ storeId: staff.store.id, userId: staff.userId }, (sql) => work(sql, staff));
}
