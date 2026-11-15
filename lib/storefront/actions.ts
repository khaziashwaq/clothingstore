"use server";

import { z } from "zod";
import { storeQuery } from "@/lib/server/request";

export type FormState = { ok: boolean; message: string } | null;

const email = z.string().trim().toLowerCase().email().max(254);

export async function subscribeToNewsletter(_: FormState, form: FormData): Promise<FormState> {
  const parsed = email.safeParse(form.get("email"));
  if (!parsed.success) return { ok: false, message: "Enter an email address like name@example.com." };
  await storeQuery((sql, { storeId }) =>
    sql("insert into newsletter_subscribers (store_id, email) values ($1, $2) on conflict do nothing", [storeId, parsed.data]),
  );
  return { ok: true, message: "You're on the list. We'll email you when new pieces drop." };
}
