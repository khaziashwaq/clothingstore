import Link from "next/link";
import { ImportForm } from "@/components/admin/ImportForm";
import { CSV_TEMPLATE } from "@/lib/admin/csv";

export const metadata = { title: "Import products" };

export default function ImportPage() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <Link href="/admin/products" className="text-sm text-ink-soft underline underline-offset-4">Products</Link>
        <h1 className="text-2xl font-bold">Import products from CSV</h1>
      </div>
      <p>One row per product. Columns: title, brand, category, condition, price, original_price, size, stock, colour, description, defects. Prices are in rupees. Condition is new_with_tags, like_new, excellent, good or fair. Stock defaults to 1. New categories are created as needed.</p>
      <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(CSV_TEMPLATE)}`} download="products-template.csv" className="w-fit underline underline-offset-4">Download a template</a>
      <ImportForm />
    </div>
  );
}
