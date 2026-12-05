import { z } from "zod";

/**
 * Delivery address fields shared by checkout and saved addresses, with the
 * messages a shopper sees. Zod's own defaults ("Too small: expected string to
 * have >=1 characters") must never reach the page.
 */
export const addressFields = {
  name: z.string().trim().min(1, "Enter your full name.").max(100, "Keep the name under 100 characters."),
  phone: z.string().trim().regex(/^[6-9][0-9]{9}$/, "Enter a 10-digit Indian mobile number."),
  line1: z.string().trim().min(3, "Enter your house, building and street.").max(200, "Keep this under 200 characters."),
  line2: z.string().trim().max(200, "Keep this under 200 characters.").default(""),
  city: z.string().trim().min(2, "Enter your city.").max(100, "Keep the city under 100 characters."),
  state: z.string().trim().min(2, "Enter your state.").max(100, "Keep the state under 100 characters."),
  postalCode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a 6-digit PIN code."),
};

/** The first message for each field, keyed by its top-level name. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".");
    errors[key] ??= issue.message;
  }
  return errors;
}

/** A rupee amount typed by staff, with messages that name the field. */
export const rupeeAmount = (label: string, max = 10_000_000) =>
  z.coerce
    .number({ error: `${label} must be a number, like 499.` })
    .min(0, `${label} can't be negative.`)
    .max(max, `${label} is too large.`);

/** An optional field: blank means "not set" (undefined), anything else must pass `schema`. */
export const blankable = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" || value === null ? undefined : value), schema.optional());
