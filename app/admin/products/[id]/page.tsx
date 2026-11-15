import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { deleteProduct, markSoldElsewhere } from "@/lib/admin/product-actions";
import { categoriesForEditor, productForEditor } from "@/lib/admin/products";

type PageProps = { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> };

export default async function EditProduct({ params, searchParams }: PageProps) {
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  const [product, categories] = await Promise.all([productForEditor(id), categoriesForEditor()]);
  if (!product) notFound();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/products" className="text-sm text-ink-soft underline underline-offset-4">Products</Link>
          <h1 className="text-2xl font-bold">{product.title}</h1>
          {created && <p role="status" className="text-ok">Product created.</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {product.status === "published" && <Link href={`/products/${product.slug}`} className="inline-flex min-h-10 items-center underline underline-offset-4">View in store</Link>}
          {product.available > 0 && (
            <form action={markSoldElsewhere}><input type="hidden" name="id" value={product.id!} /><button type="submit" className="min-h-10 rounded-[var(--control-radius)] border border-ink px-4 font-bold">Mark as sold elsewhere</button></form>
          )}
          <form action={deleteProduct}><input type="hidden" name="id" value={product.id!} /><button type="submit" className="min-h-10 rounded-[var(--control-radius)] border border-sold px-4 font-bold text-sold">Delete</button></form>
        </div>
      </div>
      <ProductEditor key={product.id} product={product} categories={categories} />
    </div>
  );
}
