"use server";

import { z } from "zod";
import { getProduct, type ProductDetail } from "./catalog";

/** A published product's details for the quick-view dialog. Public catalogue data only. */
export async function quickView(slug: string): Promise<ProductDetail | null> {
  const parsed = z.string().regex(/^[a-z0-9-]{1,100}$/).safeParse(slug);
  return parsed.success ? getProduct(parsed.data) : null;
}
