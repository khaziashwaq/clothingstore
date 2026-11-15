"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminQuery, requireStaff } from "./access";

export type CatalogState = { ok: boolean; message: string } | null;

const slugify = (v: string) => v.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 60);
const refresh = () => { revalidatePath("/admin/collections"); revalidatePath("/", "layout"); };

export async function addCategory(_: CatalogState, form: FormData): Promise<CatalogState> {
  await requireStaff();
  const name = z.string().trim().min(1, "Name the category.").max(60).safeParse(form.get("name"));
  if (!name.success) return { ok: false, message: name.error.issues[0].message };
  try {
    await adminQuery((sql, { store }) => sql(
      "insert into categories (store_id, name, slug, position) values ($1, $2, $3, (select coalesce(max(position), -1) + 1 from categories where store_id = $1))",
      [store.id, name.data, slugify(name.data) || "category"]));
  } catch (error) {
    if ((error as { code?: string }).code === "23505") return { ok: false, message: "There's already a category with that name." };
    throw error;
  }
  refresh();
  return { ok: true, message: `${name.data} added.` };
}

export async function deleteCategory(form: FormData) {
  await requireStaff();
  const id = z.string().uuid().parse(form.get("id"));
  // Products in it simply become uncategorised.
  await adminQuery((sql) => sql("delete from categories where id = $1", [id]));
  refresh();
}

const collectionSchema = z.object({
  id: z.union([z.literal(""), z.string().uuid()]).default(""),
  name: z.string().trim().min(1, "Name the collection.").max(80),
  description: z.string().trim().max(400).default(""),
  featured: z.literal("on").optional(),
  productIds: z.string().default(""),
});

export async function saveCollection(_: CatalogState, form: FormData): Promise<CatalogState> {
  await requireStaff();
  const parsed = collectionSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const c = parsed.data;
  const productIds = c.productIds.split(",").filter((s) => /^[0-9a-f-]{36}$/i.test(s));
  try {
    await adminQuery(async (sql, { store }) => {
      const [row] = c.id
        ? await sql<{ id: string }>("update collections set name = $2, description = $3, featured = $4 where id = $1 returning id", [c.id, c.name, c.description, Boolean(c.featured)])
        : await sql<{ id: string }>("insert into collections (store_id, name, slug, description, featured) values ($1, $2, $3, $4, $5) returning id",
            [store.id, c.name, slugify(c.name) || "collection", c.description, Boolean(c.featured)]);
      if (!row) throw new Error("Collection not found");
      await sql("delete from product_collections where collection_id = $1", [row.id]);
      for (const [position, productId] of productIds.entries()) {
        await sql("insert into product_collections (store_id, product_id, collection_id, position) select $1, id, $2, $3 from products where id = $4 and store_id = $1",
          [store.id, row.id, position, productId]);
      }
    });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") return { ok: false, message: "There's already a collection with that name." };
    throw error;
  }
  refresh();
  return { ok: true, message: "Collection saved." };
}

export async function deleteCollection(form: FormData) {
  await requireStaff();
  const id = z.string().uuid().parse(form.get("id"));
  await adminQuery((sql) => sql("delete from collections where id = $1", [id]));
  refresh();
}
