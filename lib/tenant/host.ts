/**
 * Works out which store a request is for from its Host header. Pure, so it is
 * unit tested; lib/server/store.ts does the database lookup.
 *
 *   rewear.thriftplatform.com  → { kind: "subdomain", slug: "rewear" }
 *   rewear.localhost:3000      → { kind: "subdomain", slug: "rewear" }   (local dev)
 *   shop.rewearstudio.in       → { kind: "custom", domain: "shop.rewearstudio.in" }
 *   thriftplatform.com         → { kind: "platform" }
 */
export type HostMatch =
  | { kind: "subdomain"; slug: string }
  | { kind: "custom"; domain: string }
  | { kind: "platform" };

const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
/** Subdomains that belong to the platform itself, never to a store. */
const RESERVED = new Set(["www", "app", "admin", "api", "platform"]);

export function matchHost(rawHost: string | null | undefined, platformDomain: string): HostMatch {
  const host = (rawHost ?? "").trim().toLowerCase().replace(/\.$/, "");
  const name = host.replace(/:\d+$/, "");
  const base = platformDomain.toLowerCase().replace(/:\d+$/, "");
  if (!name || name === base || name === "localhost" || name === "127.0.0.1") return { kind: "platform" };

  for (const parent of [base, "localhost"]) {
    if (name.endsWith(`.${parent}`)) {
      const label = name.slice(0, -(parent.length + 1));
      if (!label.includes(".") && SLUG.test(label) && !RESERVED.has(label)) return { kind: "subdomain", slug: label };
      return { kind: "platform" };
    }
  }
  return { kind: "custom", domain: name };
}
