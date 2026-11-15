import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TrackOrderForm } from "@/components/store/TrackOrderForm";
import { getStorefront } from "@/lib/storefront/catalog";

export const metadata: Metadata = { title: "Track an order" };

export default async function TrackPage() {
  if (!(await getStorefront())) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 pt-10 md:px-8">
      <h1 className="display mb-6 text-5xl">Track an order</h1>
      <TrackOrderForm />
    </div>
  );
}
