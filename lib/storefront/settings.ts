import { z } from "zod";

export const THEMES = ["vintage_editorial", "minimal_streetwear", "playful_thrift"] as const;
export type Theme = (typeof THEMES)[number];

export const HOMEPAGE_SECTIONS = ["hero", "new_arrivals", "categories", "collections", "trending", "newsletter"] as const;
export type HomepageSection = (typeof HOMEPAGE_SECTIONS)[number];

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const url = z.string().url();

/** Store settings as stored in jsonb. Unknown or invalid values fall back, so a bad save never breaks a storefront. */
export const brandingSchema = z.object({
  tagline: z.string().max(140).catch("").default(""),
  logo_path: z.string().optional().catch(undefined),
  favicon_path: z.string().optional().catch(undefined),
  accent: hex.optional().catch(undefined),
  accent_ink: hex.optional().catch(undefined),
  hero: z
    .object({
      heading: z.string().max(80).catch("").default(""),
      subheading: z.string().max(200).catch("").default(""),
      image_path: z.string().optional().catch(undefined),
      cta_label: z.string().max(30).catch("Shop new arrivals").default("Shop new arrivals"),
    })
    .catch({ heading: "", subheading: "", cta_label: "Shop new arrivals" })
    .default({ heading: "", subheading: "", cta_label: "Shop new arrivals" }),
  promo_banner: z.string().max(120).catch("").default(""),
});

export const contactSchema = z.object({
  email: z.string().email().optional().catch(undefined),
  phone: z.string().max(20).optional().catch(undefined),
  instagram: url.optional().catch(undefined),
  threads: url.optional().catch(undefined),
  whatsapp: z.string().max(20).optional().catch(undefined),
  address: z.string().max(300).optional().catch(undefined),
});

export const policiesSchema = z.object({
  shipping: z.string().max(5000).catch("").default(""),
  returns: z.string().max(5000).catch("").default(""),
  privacy: z.string().max(10000).catch("").default(""),
  terms: z.string().max(10000).catch("").default(""),
});

export const shippingSchema = z.object({
  flat_rate: z.number().int().min(0).catch(0).default(0),
  free_over: z.number().int().min(0).nullable().catch(null).default(null),
});

export const homepageSchema = z.object({
  sections: z.array(z.enum(HOMEPAGE_SECTIONS)).catch([...HOMEPAGE_SECTIONS]).default([...HOMEPAGE_SECTIONS]),
});

export type Branding = z.infer<typeof brandingSchema>;
export type Contact = z.infer<typeof contactSchema>;
export type Policies = z.infer<typeof policiesSchema>;
export type ShippingSettings = z.infer<typeof shippingSchema>;

export type StoreSettings = {
  theme: Theme;
  branding: Branding;
  contact: Contact;
  policies: Policies;
  shipping: ShippingSettings;
  homepage: { sections: HomepageSection[] };
  codEnabled: boolean;
};

export function parseSettings(row: {
  theme: string; branding: unknown; contact: unknown; policies: unknown; shipping: unknown; homepage: unknown; cod_enabled: boolean;
}): StoreSettings {
  return {
    theme: (THEMES as readonly string[]).includes(row.theme) ? (row.theme as Theme) : "minimal_streetwear",
    branding: brandingSchema.parse(row.branding ?? {}),
    contact: contactSchema.parse(row.contact ?? {}),
    policies: policiesSchema.parse(row.policies ?? {}),
    shipping: shippingSchema.parse(row.shipping ?? {}),
    homepage: homepageSchema.parse(row.homepage ?? {}),
    codEnabled: row.cod_enabled,
  };
}
