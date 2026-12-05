"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { transaction } from "@/lib/server/db";
import { CONDITIONS } from "@/lib/storefront/filters";
import { adminQuery, requireStaff } from "./access";
import { csvRecords } from "./csv";
import { blankable } from "@/lib/validation/fields";

export type ImportState = { ok: boolean; message: string; errors?: string[] } | null;

const CONDITION_ALIASES: Record<string, string> = { new: "new_with_tags", nwt: "new_with_tags", "new with tags": "new_with_tags", "like new": "like_new" };
const row = z.object({
  title: z.string().min(1, "title is required").max(160),
  brand: z.string().max(80).default(""),
  category: z.string().max(60).default(""),
  condition: z.string().transform((c) => CONDITION_ALIASES[c.toLowerCase()] ?? c.toLowerCase().replace(/\s+/g, "_")).pipe(z.enum(CONDITIONS, { message: "condition must be new_with_tags, like_new, excellent, good or fair" })),
  price: z.coerce.number({ error: "price must be a number" }).min(0, "price can't be negative").max(10_000_000, "price is too large"),
  original_price: blankable(z.coerce.number({ error: "original_price must be a number" }).min(0, "original_price can't be negative")),
  size: z.string().max(40).default("One size"),
  stock: blankable(z.coerce.number({ error: "stock must be a whole number" }).int("stock must be a whole number").min(0, "stock can't be negative").max(10_000, "stock is too large")),
  colour: z.string().max(60).default(""),
  description: z.string().max(5000).default(""),
  defects: z.string().max(2000).default(""),
});

const slugify = (v: string) => v.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 90) || "piece";

/** Imports products as drafts, so photos can be added before they go on sale. All rows or none. */
export async function importProducts(_: ImportState, form: FormData): Promise<ImportState> {
  const staff = await requireStaff();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a CSV file." };
  if (file.size > 2 * 1024 * 1024) return { ok: false, message: "That file is over 2 MB. Split it into smaller files." };
  const records = csvRecords(await file.text());
  if (!records.length) return { ok: false, message: "The file has no product rows." };
  if (records.length > 500) return { ok: false, message: "Import up to 500 products at a time." };

  const errors: string[] = [];
  const rows = records.map((record, i) => {
    const parsed = row.safeParse(record);
    if (!parsed.success) errors.push(`Row ${i + 2}: ${parsed.error.issues[0].message}`);
    return parsed.success ? parsed.data : null;
  });
  if (errors.length) return { ok: false, message: "Nothing was imported. Fix these rows and try again.", errors: errors.slice(0, 20) };

  const stock: { variantId: string; quantity: number }[] = [];
  await adminQuery(async (sql, { store }) => {
    const categories = new Map((await sql<{ id: string; name: string }>("select id, name from categories where store_id = $1", [store.id])).map((c) => [c.name.toLowerCase(), c.id]));
    const taken = new Set((await sql<{ slug: string }>("select slug from products where store_id = $1", [store.id])).map((r) => r.slug));
    for (const r of rows as NonNullable<(typeof rows)[number]>[]) {
      let categoryId = r.category ? categories.get(r.category.toLowerCase()) : undefined;
      if (r.category && !categoryId) {
        const [created] = await sql<{ id: string }>("insert into categories (store_id, name, slug) values ($1, $2, $3) returning id", [store.id, r.category, slugify(r.category).slice(0, 60)]);
        categoryId = created.id;
        categories.set(r.category.toLowerCase(), categoryId);
      }
      const base = slugify(`${r.brand} ${r.title}`);
      let slug = base;
      for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
      taken.add(slug);
      const [product] = await sql<{ id: string }>(
        `insert into products (store_id, slug, title, brand, category_id, condition, price, original_price, colour, description, defects, status)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'draft') returning id`,
        [store.id, slug, r.title, r.brand || null, categoryId ?? null, r.condition, Math.round(r.price * 100),
          r.original_price === undefined ? null : Math.round(r.original_price * 100), r.colour || null, r.description, r.defects],
      );
      const [variant] = await sql<{ id: string }>("insert into product_variants (store_id, product_id, size, stock_available) values ($1, $2, $3, 0) returning id", [store.id, product.id, r.size || "One size"]);
      const quantity = r.stock ?? 1;
      if (quantity > 0) stock.push({ variantId: variant.id, quantity });
    }
  });
  await transaction(async (tx) => {
    for (const s of stock) await tx.query("select app.adjust_stock($1, $2, $3, $4, 'Imported from CSV')", [staff.store.id, s.variantId, s.quantity, staff.userId]);
  });
  revalidatePath("/admin/products");
  return { ok: true, message: `Imported ${rows.length} ${rows.length === 1 ? "product" : "products"} as drafts. Add photos, then publish them.` };
}
