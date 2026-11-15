import { parseEnv } from "@neon/env";
import { z } from "zod";
import config from "@/neon";

/**
 * Server-only environment, validated once on first use. Neon-managed values come
 * from `neon deploy` / `neon env pull` (written to .env.local); app secrets are ours.
 */
let cached: ReturnType<typeof read> | null = null;

function read() {
  const neon = parseEnv(config, ["DATABASE_URL", "NEON_AUTH_BASE_URL"]);
  const app = z
    .object({
      NEON_AUTH_COOKIE_SECRET: z.string().min(32, "NEON_AUTH_COOKIE_SECRET must be at least 32 characters"),
    })
    .parse(process.env);
  return {
    databaseUrl: neon.postgres.databaseUrl,
    authBaseUrl: neon.auth.baseUrl,
    authCookieSecret: app.NEON_AUTH_COOKIE_SECRET,
  };
}

export const serverEnv = () => (cached ??= read());
