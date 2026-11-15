"use client";

import { useActionState, useState } from "react";
import { addCategory, saveCollection } from "@/lib/admin/catalog-actions";

const field = "min-h-10 w-full rounded-[var(--control-radius)] border border-rule bg-paper-raised px-3";

export function CategoryForm() {
  const [state, action, pending] = useActionState(addCategory, null);
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <label className="flex flex-1 flex-col gap-1">New category<input name="name" required className={field} placeholder="Knitwear" /></label>
      <button disabled={pending} className="min-h-10 rounded-[var(--control-radius)] bg-accent px-4 font-bold text-accent-ink">Add</button>
      <p role="status" className={`w-full ${state?.ok === false ? "text-sold" : "text-ok"}`}>{state?.message}</p>
    </form>
  );
}

export function CollectionForm({ collection, products }: { collection?: { id: string; name: string; description: string; featured: boolean; productIds: string[] }; products: { id: string; title: string }[] }) {
  const [state, action, pending] = useActionState(saveCollection, null);
  const [selected, setSelected] = useState<string[]>(collection?.productIds ?? []);
  return (
    <form action={action} className="flex flex-col gap-2 rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4">
      <input type="hidden" name="id" value={collection?.id ?? ""} />
      <input type="hidden" name="productIds" value={selected.join(",")} />
      <label className="flex flex-col gap-1">Name<input name="name" defaultValue={collection?.name} required className={field} /></label>
      <label className="flex flex-col gap-1">Description<input name="description" defaultValue={collection?.description} className={field} /></label>
      <label className="flex min-h-9 items-center gap-2"><input type="checkbox" name="featured" defaultChecked={collection?.featured} /> Feature on the homepage</label>
      <label className="flex flex-col gap-1">Products (hold Ctrl or ⌘ to pick several)
        <select multiple value={selected} onChange={(e) => setSelected(Array.from(e.target.selectedOptions, (o) => o.value))} className={`${field} h-32`}>
          {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </label>
      <button disabled={pending} className="min-h-10 rounded-[var(--control-radius)] bg-accent font-bold text-accent-ink">{collection ? "Save collection" : "Create collection"}</button>
      <p role="status" className={state?.ok === false ? "text-sold" : "text-ok"}>{state?.message}</p>
    </form>
  );
}
