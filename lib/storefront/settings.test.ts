import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSettings } from "./settings.ts";

const base = { theme: "vintage_editorial", branding: {}, contact: {}, policies: {}, shipping: {}, homepage: {}, cod_enabled: true };

test("empty settings get sensible defaults", () => {
  const s = parseSettings(base);
  assert.equal(s.theme, "vintage_editorial");
  assert.deepEqual(s.shipping, { flat_rate: 0, free_over: null });
  assert.equal(s.branding.hero.cta_label, "Shop new arrivals");
  assert.ok(s.homepage.sections.includes("new_arrivals"));
});

test("invalid saved values fall back instead of breaking the storefront", () => {
  const s = parseSettings({
    ...base,
    theme: "neon_rave",
    branding: { accent: "red", tagline: 42 },
    contact: { instagram: "not a url", email: "shop@example.com" },
    shipping: { flat_rate: -5 },
    homepage: { sections: ["hero", "nope"] },
  });
  assert.equal(s.theme, "minimal_streetwear");
  assert.equal(s.branding.accent, undefined);
  assert.equal(s.branding.tagline, "");
  assert.equal(s.contact.instagram, undefined);
  assert.equal(s.contact.email, "shop@example.com");
  assert.equal(s.shipping.flat_rate, 0);
  assert.ok(s.homepage.sections.length > 1);
});
