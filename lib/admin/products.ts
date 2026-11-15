import "server-only";
import type { EditorProduct } from "@/components/admin/ProductEditor";
import { adminQuery } from "./access";

const paise = (value: number | null) => (value === null ? "" : String(value / 100));

export async function categoriesForEditor() {
  return adminQuery((sql, { store }) => sql<{ id: string; name: string }>("select id, name from categories where store_id = $1 order by position, name", [store.id]));
}

export async function productForEditor(id: string): Promise<(EditorProduct & { slug: string; available: number }) | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return adminQuery(async (sql) => {
    const [row] = await sql<{ id: string; slug: string; title: string; brand: string | null; description: string; condition: string; defects: string; colour: string | null; category_id: string | null; price: number; original_price: number | null; status: EditorProduct["status"]; measurements: Record<string, number> }>(
      "select id, slug, title, brand, description, condition, defects, colour, category_id, price::int, original_price::int, status, measurements from products where id = $1",
      [id],
    );
    if (!row) return null;
    const [variants, images] = await Promise.all([
      sql<{ id: string; size: string; stock_available: number; price_override: number | null }>("select id, size, stock_available, price_override::int from product_variants where product_id = $1 order by position, size", [id]),
      sql<{ path: string; alt: string }>("select path, alt from product_images where product_id = $1 order by position", [id]),
    ]);
    return {
      id: row.id, slug: row.slug, title: row.title, brand: row.brand ?? "", description: row.description, condition: row.condition,
      defects: row.defects, colour: row.colour ?? "", categoryId: row.category_id ?? "", price: paise(row.price),
      originalPrice: paise(row.original_price), status: row.status,
      measurements: Object.fromEntries(Object.entries(row.measurements).map(([k, v]) => [k, String(v)])),
      variants: variants.map((v) => ({ id: v.id, size: v.size, stock: String(v.stock_available), priceOverride: paise(v.price_override) })),
      images,
      available: variants.reduce((sum, v) => sum + v.stock_available, 0),
    };
  });
}

export const blankProduct = (): EditorProduct => ({
  id: null, title: "", brand: "", description: "", condition: "", defects: "", colour: "", categoryId: "", price: "",
  originalPrice: "", status: "published", measurements: {}, variants: [{ size: "One size", stock: "1", priceOverride: "" }], images: [],
});
