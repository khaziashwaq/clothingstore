import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth/server";

/**
 * Neon Auth session handling for every request. Pages a signed-out shopper can
 * see are listed here; everything else (account, admin) needs a session, and
 * each page and action still checks authorisation on the server itself.
 */
const PUBLIC_ROUTES = ["/", "/shop", "/new", "/archive", "/categories", "/about", "/search", "/products", "/collections", "/policies", "/cart", "/checkout", "/orders", "/media", "/api/webhooks", "/api/cron", "/wishlist"];

/** First path segments the app actually serves. Anything else is a 404, not a sign-in. */
const KNOWN_SEGMENTS = new Set([...PUBLIC_ROUTES.map((route) => route.split("/")[1]), "account", "admin", "auth", "api"]);

const sessions = auth.middleware({ loginUrl: "/auth/sign-in", publicRoutes: PUBLIC_ROUTES });

export default function proxy(request: NextRequest) {
  // A mistyped or old URL ("/shpo") should reach the store's 404 page; the auth
  // middleware would treat it as protected and send the shopper to sign in.
  if (!KNOWN_SEGMENTS.has(request.nextUrl.pathname.split("/")[1] ?? "")) return NextResponse.next();
  return sessions(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|closet/|products/|brand/|fonts/).*)"],
};
