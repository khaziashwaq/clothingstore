import { auth } from "@/lib/auth/server";

/**
 * Neon Auth session handling for every request. Pages a signed-out shopper can
 * see are listed here; everything else (account, admin) needs a session, and
 * each page and action still checks authorisation on the server itself.
 */
export default auth.middleware({
  loginUrl: "/auth/sign-in",
  publicRoutes: ["/", "/shop", "/new", "/archive", "/categories", "/about", "/search", "/products", "/collections", "/policies", "/cart", "/checkout", "/orders", "/media", "/api/webhooks", "/api/cron", "/wishlist"],
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|closet/|products/|brand/|fonts/).*)"],
};
