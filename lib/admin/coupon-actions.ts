"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminQuery, requireStaff } from "./access";

export type CouponState = { ok: boolean; message: string } | null;

const schema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,32}$/, "Use 3–32 letters, numbers, dashes or underscores."),
  kind: z.enum(["percent", "fixed"]),
  value: z.coerce.number().positive("Enter a discount above zero."),
  minOrder: z.union([z.literal(""), z.coerce.number().min(0)]).default(""),
  usageLimit: z.union([z.literal(""), z.coerce.number().int().positive()]).default(""),
  startsAt: z.string().default(""),
  expiresAt: z.string().default(""),
  productIds: z.string().default(""),
});

export async function createCoupon(_: CouponState, form: FormData): Promise<CouponState> {
  await requireStaff();
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const c = parsed.data;
  if (c.kind === "percent" && c.value > 100) return { ok: false, message: "A percentage discount can't be more than 100%." };
  // Dates are yyyy-mm-dd, so they compare as text. An end before the start makes a code that can never work.
  if (c.startsAt && c.expiresAt && c.expiresAt < c.startsAt) return { ok: false, message: "The expiry date is before the start date. Pick an expiry on or after the start." };
  const value = c.kind === "percent" ? Math.round(c.value) : Math.round(c.value * 100);
  const toDate = (s: string) => (s ? new Date(`${s}T00:00:00+05:30`) : null);
  const productIds = c.productIds.split(",").map((s) => s.trim()).filter((s) => /^[0-9a-f-]{36}$/i.test(s));
  try {
    await adminQuery(async (sql, { store }) => {
      const [coupon] = await sql<{ id: string }>(
        `insert into coupons (store_id, code, kind, value, min_order, usage_limit, starts_at, expires_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
        [store.id, c.code, c.kind, value, c.minOrder === "" ? 0 : Math.round(c.minOrder * 100), c.usageLimit === "" ? null : c.usageLimit, toDate(c.startsAt), toDate(c.expiresAt)],
      );
      for (const productId of productIds) {
        await sql("insert into coupon_products (store_id, coupon_id, product_id) select $1, $2, id from products where id = $3 and store_id = $1", [store.id, coupon.id, productId]);
      }
    });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") return { ok: false, message: `There's already a code called ${c.code}.` };
    throw error;
  }
  revalidatePath("/admin/coupons");
  return { ok: true, message: `${c.code} created.` };
}

export async function setCouponActive(form: FormData) {
  await requireStaff();
  const id = z.string().uuid().parse(form.get("id"));
  const active = form.get("active") === "true";
  await adminQuery((sql) => sql("update coupons set active = $2 where id = $1", [id, active]));
  revalidatePath("/admin/coupons");
}
