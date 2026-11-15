import { createNeonAuth } from "@neon/auth/next/server";
import { serverEnv } from "@/lib/server/env";

/** Neon Managed Better Auth. Users and sessions live in the `neon_auth` schema. */
export const auth = createNeonAuth({
  baseUrl: serverEnv().authBaseUrl,
  cookies: { secret: serverEnv().authCookieSecret },
});
