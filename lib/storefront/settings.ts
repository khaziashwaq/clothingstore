import { z } from "zod";

export const THEMES = ["vintage_editorial", "minimal_streetwear", "playful_thrift", "y2k_archive", "indie_sleaze", "underground_archive"] as const;
export type Theme = (typeof THEMES)[number];

/** Themes built on the immersive editorial homepage (hero cover, archive rail, spotlight, story). */
export const isEditorial = (theme: Theme) => theme === "vintage_editorial" || theme === "y2k_archive" || theme === "indie_sleaze" || theme === "underground_archive";

export const HOMEPAGE_SECTIONS = ["hero", "collections", "new_arrivals", "archive", "spotlight", "story", "trending", "categories", "newsletter"] as const;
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
  /** The store's philosophy, for the homepage story section and the About page. */
  story: z
    .object({
      heading: z.string().max(80).catch("").default(""),
      body: z.string().max(5000).catch("").default(""),
    })
    .catch({ heading: "", body: "" })
    .default({ heading: "", body: "" }),
});

/** Editorial defaults a store can overwrite in its settings. Generic to any thrift store, never store-specific. */
/** Y2K Archive's own default words, used until the owner writes theirs. */
export const Y2K_DEFAULTS = {
  heroHeading: "Not new. Still iconic.",
  statement: "Secondhand, first pick.",
};

/** Indie Sleaze's own default words. */
export const SLEAZE_DEFAULTS = {
  heroHeading: "Already broken in.",
  statement: "Secondhand, hand-picked, photographed as is.",
};

/** Underground Archive's own default words. */
export const ARCHIVE_DEFAULTS = {
  heroHeading: "Not made to fit in.",
  statement: "Good clothes never die.",
  storyHeading: "Not everything needs to be new.",
  storyBody: "We find pieces worth wearing again. Independent finds. Old favourites. No uniform required.",
};

export const EDITORIAL_DEFAULTS = {
  heroHeading: "The past looks good on you.",
  statement: "Found, not manufactured.",
  storyHeading: "Good clothes never really leave.",
  storyBody:
    "Every piece here has lived a little already. We look for the well-made, the unusual and the quietly perfect, check every seam, and photograph each one as it is, flaws included, so it can go on to its next life with you.",
};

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
