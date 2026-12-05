import { notFound } from "next/navigation";
import { getProduct, getStorefront } from "@/lib/storefront/catalog";

/**
 * Checks the piece exists before the page's loading state starts streaming, so an
 * unknown or unpublished slug answers with a real 404 status, not a 200. The
 * lookup is cached per request, so the page reuses it.
 */
export default async function ProductLayout({ children, params }: LayoutProps<"/products/[slug]">) {
  const { slug } = await params;
  if (!(await getStorefront()) || !(await getProduct(slug))) notFound();
  return children;
}
