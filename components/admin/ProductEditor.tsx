"use client";

import Image from "next/image";
import { startTransition, useActionState, useState } from "react";
import { saveProduct, type ActionState } from "@/lib/admin/product-actions";
import { imageUrl } from "@/lib/storefront/catalog-shared";
import { CONDITION_LABELS, CONDITIONS } from "@/lib/storefront/filters";

export type EditorProduct = {
  id: string | null;
  title: string;
  brand: string;
  description: string;
  condition: string;
  defects: string;
  colour: string;
  categoryId: string;
  price: string;
  originalPrice: string;
  status: "draft" | "published" | "archived";
  measurements: Record<string, string>;
  variants: { id?: string; size: string; stock: string; priceOverride: string }[];
  images: { path: string; alt: string }[];
};

const field = "min-h-10 w-full rounded-[var(--control-radius)] border border-rule bg-paper-raised px-3 aria-[invalid=true]:border-2 aria-[invalid=true]:border-sold";
const MEASUREMENTS = [["chest", "Chest"], ["pitToPit", "Pit to pit"], ["length", "Length"], ["shoulders", "Shoulders"], ["sleeve", "Sleeve"], ["waist", "Waist"], ["inseam", "Inseam"], ["legOpening", "Leg opening"]] as const;

/** Shrinks a photo to at most 2000px on its long side, as JPEG, before upload. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.convertToBlob({ type: "image/jpeg", quality: 0.86 });
}

export function ProductEditor({ product, categories }: { product: EditorProduct; categories: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveProduct.bind(null, product.id), null);
  const [p, setP] = useState(product);
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const set = <K extends keyof EditorProduct>(key: K, value: EditorProduct[K]) => setP((current) => ({ ...current, [key]: value }));
  const err = (key: string) => state?.fieldErrors?.[key];
  // Every field that can fail gets a red border and its message underneath, tied
  // together for screen readers, so "Fix the highlighted fields" always points somewhere.
  const errorId = (key: string) => `product-error-${key.replace(/\./g, "-")}`;
  const invalid = (key: string) => ({ "aria-invalid": Boolean(err(key)), "aria-describedby": err(key) ? errorId(key) : undefined });
  const problem = (key: string) => (err(key) ? <span id={errorId(key)} className="text-sm text-sold">{err(key)}</span> : null);

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    setUploadError("");
    for (const file of Array.from(files)) {
      setUploading((n) => n + 1);
      try {
        const body = new FormData();
        body.append("file", await shrink(file), "photo.jpg");
        const response = await fetch("/admin/api/images", { method: "POST", body });
        const data = (await response.json()) as { path?: string; error?: string };
        if (!response.ok || !data.path) throw new Error(data.error ?? "Upload failed.");
        setP((current) => ({ ...current, images: [...current.images, { path: data.path!, alt: "" }] }));
      } catch (error) {
        setUploadError(`${file.name}: ${(error as Error).message}`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }

  const move = (from: number, to: number) =>
    setP((current) => {
      const images = [...current.images];
      const [item] = images.splice(from, 1);
      images.splice(to, 0, item);
      return { ...current, images };
    });

  const payload = JSON.stringify({
    ...p,
    measurements: Object.fromEntries(Object.entries(p.measurements).filter(([, v]) => v !== "")),
  });

  return (
    // Submitted by hand rather than with action={...}: React resets a form after its
    // action runs, which would put the selects back to their first option while the
    // (controlled) state keeps the real values. Every field here is controlled.
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="grid gap-8 xl:grid-cols-[3fr_2fr]"
    >
      <input type="hidden" name="payload" value={payload} />
      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-3 rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4">
          <h2 className="font-bold">Photos</h2>
          <p className="text-sm text-ink-soft">The first photo is the one shoppers see in the grid. Photos are resized for the web before upload.</p>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {p.images.map((img, i) => (
              <li key={img.path} className="flex flex-col gap-1">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--control-radius)] bg-paper">
                  <Image src={imageUrl(img.path)} alt={img.alt || `Photo ${i + 1}`} fill sizes="160px" className="object-cover" />
                </div>
                <div className="flex justify-between text-sm">
                  <button type="button" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move photo ${i + 1} earlier`} className="min-h-9 px-2 disabled:opacity-30">←</button>
                  <button type="button" onClick={() => set("images", p.images.filter((_, j) => j !== i))} aria-label={`Remove photo ${i + 1}`} className="min-h-9 px-2 underline">Remove</button>
                  <button type="button" disabled={i === p.images.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move photo ${i + 1} later`} className="min-h-9 px-2 disabled:opacity-30">→</button>
                </div>
              </li>
            ))}
          </ul>
          <label className="inline-flex min-h-10 w-fit cursor-pointer items-center rounded-[var(--control-radius)] border border-ink px-4 font-bold has-[:focus-visible]:outline-2">
            {uploading ? `Uploading ${uploading}…` : "Add photos"}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} className="sr-only" />
          </label>
          {uploadError && <p role="alert" className="text-sm text-sold">{uploadError}</p>}
          {problem("images")}
        </section>

        <section className="grid gap-3 rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">Details</h2>
          <label className="flex flex-col gap-1 sm:col-span-2">Title<input value={p.title} onChange={(e) => set("title", e.target.value)} required className={field} {...invalid("title")} />{problem("title")}</label>
          <label className="flex flex-col gap-1">Brand<input value={p.brand} onChange={(e) => set("brand", e.target.value)} className={field} /></label>
          <label className="flex flex-col gap-1">Colour<input value={p.colour} onChange={(e) => set("colour", e.target.value)} className={field} /></label>
          <label className="flex flex-col gap-1">Category
            <select value={p.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={field}>
              <option value="">No category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1">Condition
            <select value={p.condition} onChange={(e) => set("condition", e.target.value)} required className={field} {...invalid("condition")}>
              <option value="" disabled>Choose…</option>
              {CONDITIONS.map((c) => <option key={c} value={c}>{CONDITION_LABELS[c]}</option>)}
            </select>
            {problem("condition")}
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">Flaws and wear
            <textarea value={p.defects} onChange={(e) => set("defects", e.target.value)} rows={2} placeholder="Stains, repairs, alterations, fading. Leave empty if there are none." className={`${field} py-2`} />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">Description<textarea value={p.description} onChange={(e) => set("description", e.target.value)} rows={4} className={`${field} py-2`} /></label>
        </section>

        <section className="flex flex-col gap-3 rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4">
          <h2 className="font-bold">Measurements, laid flat (inches)</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {MEASUREMENTS.map(([key, label]) => (
              <label key={key} className="flex flex-col gap-1 text-sm">{label}
                <input inputMode="decimal" value={p.measurements[key] ?? ""} onChange={(e) => set("measurements", { ...p.measurements, [key]: e.target.value })} className={field} {...invalid(`measurements.${key}`)} />
                {problem(`measurements.${key}`)}
              </label>
            ))}
          </div>
        </section>
      </div>

      <div className="flex flex-col gap-6">
        <section className="grid grid-cols-2 gap-3 rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4">
          <h2 className="col-span-2 font-bold">Price</h2>
          <label className="flex flex-col gap-1">Selling price (₹)<input inputMode="decimal" value={p.price} onChange={(e) => set("price", e.target.value)} required className={field} {...invalid("price")} />{problem("price")}</label>
          <label className="flex flex-col gap-1">Original price (₹, optional)<input inputMode="decimal" value={p.originalPrice} onChange={(e) => set("originalPrice", e.target.value)} placeholder="Shows a discount" className={field} {...invalid("originalPrice")} />{problem("originalPrice")}</label>
        </section>

        <section className="flex flex-col gap-3 rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4">
          <h2 className="font-bold">Sizes and stock</h2>
          <p className="text-sm text-ink-soft">A one-of-one piece has one size with 1 in stock.</p>
          {p.variants.map((v, i) => (
            <div key={v.id ?? i} className="grid grid-cols-[2fr_1fr_1.5fr_auto] items-end gap-x-2 gap-y-1">
              <label className="flex flex-col gap-1 text-sm">Size<input value={v.size} onChange={(e) => set("variants", p.variants.map((x, j) => (j === i ? { ...x, size: e.target.value } : x)))} required className={field} {...invalid(`variants.${i}.size`)} /></label>
              <label className="flex flex-col gap-1 text-sm">Stock<input inputMode="numeric" value={v.stock} onChange={(e) => set("variants", p.variants.map((x, j) => (j === i ? { ...x, stock: e.target.value } : x)))} className={field} {...invalid(`variants.${i}.stock`)} /></label>
              <label className="flex flex-col gap-1 text-sm">Own price (₹)<input inputMode="decimal" value={v.priceOverride} onChange={(e) => set("variants", p.variants.map((x, j) => (j === i ? { ...x, priceOverride: e.target.value } : x)))} placeholder="Same" className={field} {...invalid(`variants.${i}.priceOverride`)} /></label>
              <button type="button" disabled={p.variants.length === 1} onClick={() => set("variants", p.variants.filter((_, j) => j !== i))} aria-label={`Remove size ${v.size || i + 1}`} className="min-h-10 px-2 underline disabled:opacity-30">Remove</button>
              <div className="col-span-4 flex flex-col">
                {problem(`variants.${i}.size`)}{problem(`variants.${i}.stock`)}{problem(`variants.${i}.priceOverride`)}
              </div>
            </div>
          ))}
          <button type="button" onClick={() => set("variants", [...p.variants, { size: "", stock: "1", priceOverride: "" }])} className="min-h-10 w-fit underline underline-offset-4">Add a size</button>
          {problem("variants")}
        </section>

        <section className="flex flex-col gap-3 rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4">
          <label className="flex flex-col gap-1 font-bold">Visibility
            <select value={p.status} onChange={(e) => set("status", e.target.value as EditorProduct["status"])} className={`${field} font-normal`}>
              <option value="draft">Draft: only you can see it</option>
              <option value="published">Published: on sale in the store</option>
              <option value="archived">Archived: hidden, kept for records</option>
            </select>
          </label>
          <button type="submit" disabled={pending || uploading > 0} className="min-h-11 rounded-[var(--control-radius)] bg-accent font-bold text-accent-ink disabled:opacity-60">
            {pending ? "Saving…" : product.id ? "Save changes" : "Create product"}
          </button>
          <p role="status" className={state?.ok === false ? "text-sold" : "text-ok"}>{state?.message}</p>
        </section>
      </div>
    </form>
  );
}
