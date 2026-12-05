"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { blankable, rupeeAmount } from "@/lib/validation/fields";
import { transaction } from "@/lib/server/db";
import { encryptSecret } from "@/lib/server/secrets";
import { forgetStorefronts } from "@/lib/storefront/catalog";
import { HOMEPAGE_SECTIONS, THEMES } from "@/lib/storefront/settings";
import { adminQuery, requireOwner } from "./access";

export type SettingsState = { ok: boolean; message: string } | null;

const optional = (schema: z.ZodString) => z.union([z.literal(""), schema]).default("");
const hex = optional(z.string().regex(/^#[0-9a-fA-F]{6}$/, "Colours look like #1a2b3c."));
const brandingPath = (storeId: string) => optional(z.string().refine((p) => p.startsWith(`stores/${storeId}/branding/`), "Upload the image again."));

const done = (message = "Saved.") => {
  forgetStorefronts();
  revalidatePath("/", "layout");
  return { ok: true, message };
};
const fail = (error: z.ZodError) => ({ ok: false, message: error.issues[0].message });

export async function saveStoreBasics(_: SettingsState, form: FormData): Promise<SettingsState> {
  await requireOwner();
  const parsed = z.object({
    name: z.string().trim().min(1, "Add a store name.").max(80),
    status: z.enum(["draft", "active"]),
    tagline: z.string().trim().max(140).default(""),
    promoBanner: z.string().trim().max(120).default(""),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error);
  const s = parsed.data;
  await adminQuery(async (sql, { store }) => {
    await sql("update stores set name = $2, status = $3, updated_at = now() where id = $1 and status <> 'suspended'", [store.id, s.name, s.status]);
    await sql(
      `update store_settings set branding = branding || jsonb_build_object('tagline', $2::text, 'promo_banner', $3::text), updated_at = now() where store_id = $1`,
      [store.id, s.tagline, s.promoBanner],
    );
  });
  return done();
}

export async function saveLook(_: SettingsState, form: FormData): Promise<SettingsState> {
  const { store } = await requireOwner();
  const parsed = z.object({
    theme: z.enum(THEMES),
    accent: hex,
    accentInk: hex,
    logoPath: brandingPath(store.id),
    faviconPath: brandingPath(store.id),
    heroHeading: z.string().trim().max(80).default(""),
    heroSubheading: z.string().trim().max(200).default(""),
    heroCta: z.string().trim().max(30).default(""),
    heroImagePath: brandingPath(store.id),
    storyHeading: z.string().trim().max(80).default(""),
    storyBody: z.string().trim().max(5000).default(""),
    sections: z.string().default(""),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error);
  const s = parsed.data;
  const sections = s.sections.split(",").filter((x): x is (typeof HOMEPAGE_SECTIONS)[number] => (HOMEPAGE_SECTIONS as readonly string[]).includes(x));
  const strip = (value: Record<string, unknown>) => Object.fromEntries(Object.entries(value).filter(([, v]) => v !== "" && v !== undefined));
  await adminQuery((sql) =>
    sql(
      `update store_settings set theme = $2, branding = (branding - 'accent' - 'accent_ink' - 'logo_path' - 'favicon_path' - 'hero' - 'story') || $3::jsonb,
              homepage = jsonb_build_object('sections', $4::jsonb), updated_at = now()
       where store_id = $1`,
      [store.id, s.theme,
        strip({ accent: s.accent, accent_ink: s.accentInk, logo_path: s.logoPath, favicon_path: s.faviconPath,
          hero: strip({ heading: s.heroHeading, subheading: s.heroSubheading, cta_label: s.heroCta, image_path: s.heroImagePath }),
          story: strip({ heading: s.storyHeading, body: s.storyBody }) }),
        JSON.stringify(sections)],
    ),
  );
  return done();
}

export async function saveContactAndPolicies(_: SettingsState, form: FormData): Promise<SettingsState> {
  await requireOwner();
  const parsed = z.object({
    email: optional(z.string().email("Enter a valid contact email.")),
    phone: z.string().trim().max(20).default(""),
    whatsapp: z.string().trim().max(20).default(""),
    instagram: optional(z.string().url("Instagram should be a full link, like https://instagram.com/yourstore.")),
    threads: optional(z.string().url("Threads should be a full link.")),
    address: z.string().trim().max(300).default(""),
    shipping: z.string().max(5000).default(""),
    returns: z.string().max(5000).default(""),
    privacy: z.string().max(10000).default(""),
    terms: z.string().max(10000).default(""),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error);
  const { shipping, returns, privacy, terms, ...contact } = parsed.data;
  await adminQuery((sql, { store }) =>
    sql("update store_settings set contact = $2, policies = $3, updated_at = now() where store_id = $1", [
      store.id,
      Object.fromEntries(Object.entries(contact).filter(([, v]) => v)),
      { shipping, returns, privacy, terms },
    ]),
  );
  return done();
}

export async function saveShippingAndCheckout(_: SettingsState, form: FormData): Promise<SettingsState> {
  await requireOwner();
  const parsed = z.object({
    flatRate: rupeeAmount("Shipping charge", 100_000),
    freeOver: blankable(rupeeAmount("Free shipping over")),
    codEnabled: z.literal("on").optional(),
    notificationEmail: optional(z.string().email("Enter a valid email for order alerts.")),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error);
  const s = parsed.data;
  await adminQuery((sql, { store }) =>
    sql("update store_settings set shipping = $2, cod_enabled = $3, order_notification_email = $4, updated_at = now() where store_id = $1", [
      store.id,
      { flat_rate: Math.round(s.flatRate * 100), free_over: s.freeOver === undefined ? null : Math.round(s.freeOver * 100) },
      s.codEnabled === "on",
      s.notificationEmail || null,
    ]),
  );
  return done();
}

/** Stores Razorpay keys, encrypted. Blank secret fields keep the saved value. */
export async function savePayments(_: SettingsState, form: FormData): Promise<SettingsState> {
  const { store } = await requireOwner();
  const parsed = z.object({
    keyId: z.string().trim().regex(/^rzp_(test|live)_[A-Za-z0-9]{8,40}$/, "The key ID starts with rzp_test_ or rzp_live_."),
    keySecret: z.string().trim().max(200).default(""),
    webhookSecret: z.string().trim().max(200).default(""),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error);
  const p = parsed.data;
  const mode = p.keyId.startsWith("rzp_live_") ? "live" : "test";
  const missing = await transaction(async (tx) => {
    const existing = (await tx.query<{ key_secret_ciphertext: string | null }>("select key_secret_ciphertext from store_payment_configs where store_id = $1", [store.id])).rows[0];
    if (!p.keySecret && !existing?.key_secret_ciphertext) return true;
    await tx.query(
      `insert into store_payment_configs (store_id, key_id, key_secret_ciphertext, webhook_secret_ciphertext, mode, updated_at)
       values ($1, $2, $3, $4, $5, now())
       on conflict (store_id) do update set key_id = excluded.key_id, mode = excluded.mode, updated_at = now(),
         key_secret_ciphertext = coalesce(excluded.key_secret_ciphertext, store_payment_configs.key_secret_ciphertext),
         webhook_secret_ciphertext = coalesce(excluded.webhook_secret_ciphertext, store_payment_configs.webhook_secret_ciphertext)`,
      [store.id, p.keyId, p.keySecret ? encryptSecret(p.keySecret) : null, p.webhookSecret ? encryptSecret(p.webhookSecret) : null, mode],
    );
    return false;
  });
  if (missing) return { ok: false, message: "Add the key secret." };
  return done(mode === "live" ? "Saved. Live payments are on: real money will be charged." : "Saved. Payments are in test mode.");
}
