"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { blankable, fieldErrors, rupeeAmount } from "@/lib/validation/fields";
import { transaction } from "@/lib/server/db";
import { CONDITIONS } from "@/lib/storefront/filters";
import { adminQuery, requireStaff } from "./access";

export type ActionState = { ok: boolean; message: string; fieldErrors?: Record<string, string> } | null;

const rupees = (label: string) => rupeeAmount(label).transform((r) => Math.round(r * 100));
const optionalRupees = (label: string) => blankable(rupees(label)).transform((v) => v ?? null);

const variant = z.object({
  id: z.string().uuid().optional(),
  size: z.string().trim().min(1, "Name the size, like M or Waist 30.").max(40, "Keep the size under 40 characters."),
  stock: z.coerce.number({ error: "Stock must be a whole number." }).int("Stock must be a whole number.").min(0, "Stock can't be negative.").max(10_000, "Stock is too large."),
  priceOverride: optionalRupees("Own price"),
});

const image = z.object({ path: z.string().max(300), alt: z.string().trim().max(200).default("") });

const productSchema = z.object({
  title: z.string().trim().min(1, "Add a title.").max(160),
  brand: z.string().trim().max(80).default(""),
  description: z.string().trim().max(5000).default(""),
  condition: z.enum(CONDITIONS, { message: "Choose a condition." }),
  defects: z.string().trim().max(2000).default(""),
  colour: z.string().trim().max(60).default(""),
  categoryId: z.union([z.literal(""), z.string().uuid()]).default(""),
  price: rupees("Selling price"),
  originalPrice: optionalRupees("Original price"),
  status: z.enum(["draft", "published", "archived"]),
  measurements: z.record(z.string().max(30), z.coerce.number({ error: "Measurements must be numbers, in inches." }).min(0, "Measurements can't be negative.").max(1000, "That measurement is too large.")).default({}),
  variants: z.array(variant).min(1, "Add at least one size.").max(30),
  images: z.array(image).max(20),
});

const slugify = (value: string) =>
  value.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 90) || "piece";

/**
 * Creates or updates a product with its photos and sizes. Catalogue rows go
 * through row-level security as this staff member; stock changes go through
 * app.adjust_stock so every unit added or removed is logged.
 */
export async function saveProduct(productId: string | null, _: ActionState, form: FormData): Promise<ActionState> {
  const staff = await requireStaff();
  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("payload") ?? "{}"));
  } catch {
    return { ok: false, message: "The form couldn't be read. Reload the page and try again." };
  }
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) {
    const errors = fieldErrors(parsed.error);
    const count = Object.keys(errors).length;
    return { ok: false, message: `Fix the ${count === 1 ? "highlighted field" : `${count} highlighted fields`}.`, fieldErrors: errors };
  }
  const p = parsed.data;
  // Shoppers decide from photos; a listing without one shouldn't go on sale.
  if (p.status === "published" && p.images.length === 0) {
    return { ok: false, message: "Add a photo before publishing, or save it as a draft.", fieldErrors: { images: "Add at least one photo to publish this piece." } };
  }
  const prefix = `stores/${staff.store.id}/products/`;
  if (p.images.some((img) => !img.path.startsWith(prefix) && !img.path.startsWith("/"))) {
    return { ok: false, message: "One of the photos isn't from this store. Remove it and upload again." };
  }
  const sizes = p.variants.map((v) => v.size.toLowerCase());
  if (new Set(sizes).size !== sizes.length) return { ok: false, message: "Each size can appear only once." };

  const stockChanges: { variantId: string; delta: number }[] = [];
  const id = await adminQuery(async (sql, { store }) => {
    let productIdToUse = productId;
    const values = [p.title, p.brand || null, p.description, p.condition, p.defects, p.colour || null,
      p.categoryId || null, p.price, p.originalPrice, p.status, p.measurements];

    if (productIdToUse) {
      const updated = await sql<{ id: string }>(
        `update products set title = $2, brand = $3, description = $4, condition = $5, defects = $6, colour = $7,
           category_id = $8, price = $9, original_price = $10, status = $11, measurements = $12,
           published_at = case when $11 = 'published' then coalesce(published_at, now()) else published_at end,
           updated_at = now()
         where id = $1 returning id`,
        [productIdToUse, ...values],
      );
      if (!updated[0]) throw new Error("Product not found");
    } else {
      const base = slugify(`${p.brand} ${p.title}`);
      const taken = await sql<{ slug: string }>("select slug from products where store_id = $1 and slug like $2", [store.id, `${base}%`]);
      const used = new Set(taken.map((t) => t.slug));
      let slug = base;
      for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
      const [created] = await sql<{ id: string }>(
        `insert into products (store_id, slug, title, brand, description, condition, defects, colour, category_id,
                               price, original_price, status, measurements, published_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, case when $12 = 'published' then now() end)
         returning id`,
        [store.id, slug, ...values],
      );
      productIdToUse = created.id;
    }

    // Photos: replace in the order given.
    await sql("delete from product_images where product_id = $1", [productIdToUse]);
    for (const [position, img] of p.images.entries()) {
      await sql("insert into product_images (store_id, product_id, path, alt, position) values ($1, $2, $3, $4, $5)",
        [store.id, productIdToUse, img.path, img.alt || p.title, position]);
    }

    // Sizes: update kept ones, add new ones at zero stock (stock is set below), remove dropped unsold ones.
    const existing = await sql<{ id: string; stock_available: number; stock_reserved: number; stock_sold: number }>(
      "select id, stock_available, stock_reserved, stock_sold from product_variants where product_id = $1", [productIdToUse]);
    const keep = new Set(p.variants.flatMap((v) => (v.id ? [v.id] : [])));
    for (const old of existing) {
      if (keep.has(old.id)) continue;
      if (old.stock_reserved || old.stock_sold) throw Object.assign(new Error("in_use"), { userMessage: "A size with orders can't be removed. Set its stock to 0 instead." });
      await sql("delete from product_variants where id = $1", [old.id]);
    }
    for (const [position, v] of p.variants.entries()) {
      const current = existing.find((e) => e.id === v.id);
      let variantId = v.id;
      if (current) {
        await sql("update product_variants set size = $2, price_override = $3, position = $4 where id = $1", [v.id, v.size, v.priceOverride, position]);
      } else {
        const [row] = await sql<{ id: string }>(
          "insert into product_variants (store_id, product_id, size, price_override, position, stock_available) values ($1, $2, $3, $4, $5, 0) returning id",
          [store.id, productIdToUse, v.size, v.priceOverride, position],
        );
        variantId = row.id;
      }
      const delta = v.stock - (current?.stock_available ?? 0);
      if (delta !== 0) stockChanges.push({ variantId: variantId!, delta });
    }
    return productIdToUse!;
  }).catch((error: Error & { userMessage?: string }) => {
    if (error.userMessage) return { error: error.userMessage };
    throw error;
  });
  if (typeof id === "object") return { ok: false, message: id.error };

  // Stock moves through the audited inventory function, attributed to this staff member.
  if (stockChanges.length) {
    await transaction(async (tx) => {
      for (const change of stockChanges) {
        await tx.query("select app.adjust_stock($1, $2, $3, $4, $5)", [staff.store.id, change.variantId, change.delta, staff.userId, "Set in the product editor"]);
      }
    });
  }

  revalidatePath("/admin/products");
  revalidatePath("/shop");
  if (!productId) redirect(`/admin/products/${id}?created=1`);
  return { ok: true, message: "Saved." };
}

const idSchema = z.string().uuid();

/** Takes every remaining unit off sale, for a piece sold elsewhere (in person, on Instagram). */
export async function markSoldElsewhere(form: FormData) {
  const staff = await requireStaff();
  const id = idSchema.parse(form.get("id"));
  const variants = await adminQuery((sql) =>
    sql<{ id: string; stock_available: number }>("select id, stock_available from product_variants where product_id = $1 and stock_available > 0", [id]),
  );
  await transaction(async (tx) => {
    for (const v of variants) {
      await tx.query("select app.adjust_stock($1, $2, $3, $4, $5)", [staff.store.id, v.id, -v.stock_available, staff.userId, "Marked as sold outside the store"]);
    }
  });
  revalidatePath(`/admin/products/${id}`);
  revalidatePath("/admin/products");
}

/** Deletes a product that was never ordered; archives one that was, so order history stays intact. */
export async function deleteProduct(form: FormData) {
  await requireStaff();
  const id = idSchema.parse(form.get("id"));
  await adminQuery(async (sql) => {
    const ordered = await sql("select 1 from order_items where product_id = $1 limit 1", [id]);
    if (ordered.length) await sql("update products set status = 'archived', updated_at = now() where id = $1", [id]);
    else await sql("delete from products where id = $1", [id]);
  });
  revalidatePath("/admin/products");
  redirect("/admin/products");
}

export async function setProductStatus(form: FormData) {
  await requireStaff();
  const id = idSchema.parse(form.get("id"));
  const status = z.enum(["draft", "published", "archived"]).parse(form.get("status"));
  await adminQuery((sql) =>
    sql(`update products set status = $2, published_at = case when $2 = 'published' then coalesce(published_at, now()) else published_at end, updated_at = now() where id = $1`, [id, status]),
  );
  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${id}`);
}
