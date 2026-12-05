import { notFound } from "next/navigation";
import { getCollection, getStorefront } from "@/lib/storefront/catalog";

/** Checks the collection exists before streaming starts, so a bad link gets a real 404. */
export default async function CollectionLayout({ children, params }: LayoutProps<"/collections/[slug]">) {
  const { slug } = await params;
  if (!(await getStorefront()) || !(await getCollection(slug))) notFound();
  return children;
}
