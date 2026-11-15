import { ProductEditor } from "@/components/admin/ProductEditor";
import { blankProduct, categoriesForEditor } from "@/lib/admin/products";

export const metadata = { title: "Add a product" };

export default async function NewProduct() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Add a product</h1>
      <ProductEditor product={blankProduct()} categories={await categoriesForEditor()} />
    </div>
  );
}
