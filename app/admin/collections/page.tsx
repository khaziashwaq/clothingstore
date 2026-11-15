import { CategoryForm, CollectionForm } from "@/components/admin/CatalogForms";
import { adminQuery } from "@/lib/admin/access";
import { deleteCategory, deleteCollection } from "@/lib/admin/catalog-actions";

export const metadata = { title: "Collections and categories" };

export default async function AdminCollections() {
  const [categories, collections, products] = await adminQuery((sql, { store }) => Promise.all([
    sql<{ id: string; name: string; products: number }>("select c.id, c.name, (select count(*) from products p where p.category_id = c.id)::int as products from categories c where c.store_id = $1 order by c.position, c.name", [store.id]),
    sql<{ id: string; name: string; description: string; featured: boolean; productIds: string[] | null }>(
      `select c.id, c.name, c.description, c.featured, (select array_agg(pc.product_id order by pc.position) from product_collections pc where pc.collection_id = c.id) as "productIds"
       from collections c where c.store_id = $1 order by c.position, c.name`, [store.id]),
    sql<{ id: string; title: string }>("select id, title from products where store_id = $1 and status <> 'archived' order by title", [store.id]),
  ]));
  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <h1 className="text-2xl font-bold">Collections and categories</h1>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Categories</h2>
        <p className="text-sm text-ink-soft">Shoppers filter by category. Each product has at most one.</p>
        <ul className="flex flex-col divide-y divide-rule rounded-[var(--card-radius)] border border-rule bg-paper-raised">
          {categories.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-2">
              <span>{c.name} <span className="text-sm text-ink-soft">({c.products})</span></span>
              <form action={deleteCategory}><input type="hidden" name="id" value={c.id} /><button className="min-h-9 text-sm text-sold underline">Delete</button></form>
            </li>
          ))}
        </ul>
        <CategoryForm />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Collections</h2>
        <p className="text-sm text-ink-soft">Hand-picked groups, like “Y2K denim” or “Under ₹1,000”. A product can be in many.</p>
        {collections.map((c) => (
          <div key={c.id} className="flex flex-col gap-2">
            <CollectionForm collection={{ ...c, productIds: c.productIds ?? [] }} products={products} />
            <form action={deleteCollection}><input type="hidden" name="id" value={c.id} /><button className="min-h-9 text-sm text-sold underline">Delete {c.name}</button></form>
          </div>
        ))}
        <h3 className="font-bold">New collection</h3>
        <CollectionForm products={products} />
      </section>
    </div>
  );
}
