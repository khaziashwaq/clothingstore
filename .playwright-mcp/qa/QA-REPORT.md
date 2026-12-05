# SSNCEE storefront and admin: browser QA audit

**Date:** 19 Nov 2026 · **Target:** http://localhost:3000 (`next dev`, Neon `dev` branch) · **Tool:** Playwright MCP (Chromium), with axe-core for accessibility
**Branch / commit:** `platform` @ `66922ea` · **Overall score: 82 / 100**

---

## 1. Executive summary

SSNCEE is in good shape. The main buying path works from start to finish in a real browser: browse → filter → quick view → bag → checkout → cash-on-delivery order → confirmation → tracking → admin cancellation → stock released. Data changes persist after reload throughout (bag, wishlist, addresses, products, coupons, order status). Security basics are solid:
- order links are token-protected
- the order tracker doesn't reveal whether an order exists
- shoppers can't reach admin
- `redirectTo` is sanitised
- search input is escaped

Across 66 public pages and 19 admin pages, at four viewport widths, there were **no console errors, no broken images and no horizontal overflow**. Keyboard focus rings are visible everywhere, and admin pages had zero axe violations.

The problems are mostly in **messaging and edge states**, not core logic:

- **Every failed sign-in or sign-up says "We couldn't reach the server."** A wrong password, an unknown email and a duplicate account all look like a network outage (High).
- **The bag page first says "Your bag is empty", and checkout first shows "Place order, ₹0"** before the real bag loads (High).
- Missing pages return HTTP 200 instead of 404, and unknown URLs redirect to sign-in.
- Raw developer validation text ("Too small: expected string to have >=1 characters") reaches shoppers.
- Several admin rough edges: the error message points at highlighted fields that aren't highlighted, coupons can have an expiry before their start, and new products default to Published.

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 12 |
| Low | 17 |

---

## 2. Pages and features tested

**Storefront (66 URLs crawled):** `/`, `/shop` (all 6 categories, 11 brand searches), `/new`, `/categories`, `/archive`, `/about`, `/search` (and 12 queries), 12 product pages, `/cart`, `/checkout`, `/orders/[id]`, `/orders/track`, `/wishlist`, `/account`, `/auth/sign-in|sign-up|forgot-password`, `/policies/*`, plus 404 probes.

**Admin (19 URLs, signed in as the test owner):** overview, orders (list, filters, detail), products (list, low-stock filter, new, edit, import), collections, customers (list, detail), coupons, settings.

**User journeys run end to end:**
1. Guest: browse → filter → product → zoom → add to bag → quick view → bag → remove → checkout (validation) → COD order #1002 → confirmation → track by number and email.
2. Shopper: sign in (bad and good password) → save piece → wishlist → unsave → add, list and delete address → checkout prefilled → sign out.
3. Owner: sign in → admin sweep → create, edit, unpublish and delete a product → create, apply and turn off coupons → cancel order #1002 → confirm the stock is released on the storefront.
4. Access control: shopper tries admin pages and the admin image API; anonymous visitor opens an order with no token or a wrong token.

**Not tested, deliberately:**
- Online payment (Razorpay isn't configured for this store, so only cash on delivery is available).
- Forgot-password submit (Neon Auth would really send the email).
- Google OAuth.
- Admin store settings save (avoided changing live store config).
- CSV import upload.
- Photo upload.

---

## 3. Bugs

### HIGH

#### H1. Wrong password, unknown email and duplicate sign-up all show "We couldn't reach the server"
- **Where:** `/auth/sign-in`, `/auth/sign-up` · `components/auth/AuthForm.tsx:40-41`
- **Steps:**
  1. Go to `/auth/sign-in`.
  2. Enter a real account's email and a wrong password.
  3. Click **Sign in**.
- **Expected:** "That email and password don't match…" (this message already exists in `message()` at line 18).
- **Actual:** "We couldn't reach the server. Check your connection and try again." The console shows `401 (Unauthorized)`. The same happens for an unknown email, and for sign-up with an existing email (which should say "There's already an account…").
- **Cause:** the auth client *throws* on a 4xx instead of returning `{ error }`, so the `catch {}` swallows it and the friendly mapping in `message()` never runs.
- **Screenshot:** `signin-wrong-password.png`, `signup-duplicate.png`

#### H2. Bag and checkout render a wrong state before the bag loads
- **Where:** `/cart`, `/checkout`
- **Steps:**
  1. Add any piece to the bag.
  2. Open `/cart` directly (or reload it).
  3. Open `/checkout` directly.
- **Actual on `/cart`:** "Your bag is empty. Browse the shop" for about 1.5 s, then skeletons, then the items at about 3 s.
- **Actual on `/checkout`:** the order summary shows an empty list, "Subtotal ₹0 / Total ₹0", and an **enabled** "Place order, ₹0" button for about 3 s.
- **Why it matters:** a shopper can conclude their bag was lost and leave. The server re-prices the order, so ₹0 can't actually be charged, but the button shouldn't be clickable.
- **Note:** the timings are from dev mode; production will be faster, but the server always renders the empty state because the bag lives in `localStorage`.
- **Screenshots:** `cart.png` (skeleton phase), `checkout.png`

### MEDIUM

#### M1. Not-found pages return HTTP 200 (soft 404s)
- **Steps:** request `/products/does-not-exist`, `/collections/does-not-exist`, `/policies/nope` or `/orders/<random-uuid>`.
- **Actual:** the page shows "404 · This page could not be found", but the HTTP status is **200**. The title is the bare "SSNCEE" (or "Policy | SSNCEE" / "Your order | SSNCEE").
- **Why it matters:** search engines index these as real pages.
- **Likely cause:** `app/(store)/loading.tsx` starts streaming before `notFound()` runs, which locks in a 200 status.
- **Screenshot:** `qa-policies-shipping.png`

#### M2. Unknown URLs redirect to sign-in instead of a 404
- **Steps:** visit `/does-not-exist` (or any typo, e.g. `/shpo`) while signed out.
- **Actual:** you're sent to `/auth/sign-in`.
- **Cause:** `proxy.ts` treats every path not in `publicRoutes` as protected.

#### M3. Raw developer validation text shown to shoppers
- **Steps:** on checkout, or on the saved-address form in `/account`, submit a name or street that is only whitespace, a one-character street, or a one-character city. (The browser's required check lets whitespace through, and the server catches it.)
- **Actual:** "Too small: expected string to have >=1 characters", ">=3 characters", ">=2 characters".
- **Also:** the address form shows only **one** message for seven empty fields.
- **Screenshot:** `checkout-server-validation.png`

#### M4. Admin product form says "Fix the highlighted fields." but nothing is highlighted
- **Steps:**
  1. In admin, open any product.
  2. Set **Selling price** to `-50`.
  3. Click **Save changes**.
- **Actual:** the save is correctly rejected, but the price field has no error styling or message, so the owner can't tell what to fix. The same happens on **Create product** with empty or invalid fields.
- **Screenshot:** `admin-negative-price.png`

#### M5. Search doesn't match "stussy" to "Stüssy"
- **Steps:** search `stussy` on `/search` or `/shop`.
- **Actual:** 0 results ("Nothing matches 'stussy'").
- **Fix:** match accent-insensitively (e.g. Postgres `unaccent`, or normalise with NFD before indexing).

#### M6. A cancelled cash-on-delivery order still tells the customer to pay
- **Steps:**
  1. Place a COD order.
  2. In admin, set it to **Cancelled**.
  3. Open the customer's order link.
- **Actual:** "ORDER #1002 · Cancelled · **Pay ₹3,599 in cash when it arrives.**"
- **Also:** admin still shows "Payment: Cash on delivery: created".

#### M7. Coupons accept an expiry date before the start date
- **Steps:** on `/admin/coupons`, create a code with Starts `31 Dec 2026` and Expires `1 Dec 2026`.
- **Actual:** "QAAUDITDATES created." The code can never work, and the list only shows "until 1 Dec 2026", which hides the problem.

#### M8. New products default to Published
- **Steps:** open `/admin/products/new`, fill only the required fields, and click **Create product**.
- **Actual:** the Visibility dropdown is pre-set to "Published: on sale in the store", so a photo-less product went live immediately (confirmed on `/shop?q=QA TEST`).
- **Suggestion:** default to Draft, or block publishing when there are no photos.

#### M9. The order tracker rejects the "#1002" format the site itself shows
- **Steps:**
  1. The confirmation page shows "ORDER #1002".
  2. On `/orders/track`, enter `#1002` and the correct email.
- **Actual:** "Enter your order number and the email you ordered with." `1002` without the `#` works.
- **Fix:** strip a leading `#` and whitespace before looking the order up.

#### M10. The store has no shipping, returns, privacy or terms policies
- All four `/policies/*` pages 404, and the footer correctly hides their links.
- Indian e-commerce rules, and Razorpay onboarding, expect at least returns, privacy and terms pages. This is a content task in admin settings, not a code fix.

#### M11. Announcement ticker has invalid list structure on every page (axe: *critical*)
- `.ua-marquee-track` has `role="list"` but contains `<ul>` children, which isn't allowed (`aria-required-children`).
- Screen readers may announce it incorrectly.
- **Fix:** drop the outer `role="list"` (keep the `aria-label` on a `region`), or make the items `listitem`s directly.

#### M12. Server warning during checkout: concurrent queries on one Postgres client
- **Evidence:** console message (Server): `DeprecationWarning: Calling client.query() when the client is already executing a query is deprecated and will be removed in pg@9.0`, logged while the order confirmation loaded.
- **Likely source:** `lib/commerce/orders.ts:26`, where `Promise.all` runs three queries on one `sql` client that is probably bound to a transaction or connection.
- This works today but will break when `pg` is upgraded to v9. Run those queries one after another, or on the pool.

### LOW

| # | Issue | Where / steps |
|---|---|---|
| L1 | Signed-out **Save** briefly fills the heart and says "Saved", then redirects to sign-in. | Product page, signed out → **Save for later** |
| L2 | An applied discount code is lost on reload. | Checkout → apply `QAAUDIT10` → reload |
| L3 | No warning when min price > max price, and the filter chip shows "From ₹5000" without the comma used elsewhere (₹5,000). | `/shop?min=5000&max=1000` (`qa-shop-empty-minmax.png`) |
| L4 | Shop filter URLs carry empty parameters. | e.g. `/shop?q=&category=&min=&max=&sort=price_asc` |
| L5 | Deleting a saved address and cancelling an order (both permanent) have no confirmation step. | `/account` → Remove; admin order → Mark as cancelled |
| L6 | Admin 404 page is bare: no admin nav, no `<main>`, no link back. | `/admin/products/<deleted-id>` |
| L7 | The admin image API answers unauthorised calls with a redirect to an HTML page instead of 401/403 JSON. | POST `/admin/api/images` as a shopper |
| L8 | Auth pages have no page title (just "SSNCEE"). | `/auth/sign-in`, `/auth/sign-up`, `/auth/forgot-password` |
| L9 | A signed-in user who visits `/auth/sign-in` isn't redirected away. | Sign in, then open `/auth/sign-in` |
| L10 | "Forgot your password?" drops `redirectTo`, so after a reset the shopper lands on `/`. | `AuthForm.tsx:174` |
| L11 | No typo tolerance in search. | `jakcet` → 0 results |
| L12 | Duplicated brand in a product title: "Bering Blouson Moto **Bering** Femme Riding Jacket" (content). | `/products/bering-blouson-moto-femme-jacket` |
| L13 | On mobile, the "Bag" label in the bottom tab bar sits a few pixels lower than the other four labels. | `mobile-shop.png` |
| L14 | Coupons can only be turned off, never deleted, so test codes pile up. | `/admin/coupons` |
| L15 | Free-text **State** field accepts anything (e.g. "Zz"). A dropdown of Indian states would avoid courier failures. | Checkout, account address |
| L16 | Mobile number and PIN aren't checked in the browser (no `pattern`), only after a server round-trip. | Checkout: enter phone `12` |
| L17 | The error text on sign-in renders in body colour, not the red used for errors elsewhere. | `signin-wrong-password.png` |

---

## 4. Functional testing results

| Area | Result | Notes |
|---|---|---|
| Navigation (header, footer, breadcrumbs, mobile tab bar) | ✅ Pass | All 85 internal links resolve |
| Category, brand, size, condition and price filters | ✅ Pass | Combined filters return exactly the expected items |
| Sorting (newest, price ↑/↓, popular) | ✅ Pass | Price orders verified numerically |
| Invalid query parameters | ✅ Pass | Bad sort, category, page or price fall back safely; `<script>` is escaped |
| Pagination | n/a | Only 10–11 items; `?page=2` correctly empty |
| Search (`/search`, `/shop?q=`) | ⚠️ Partial | Case, partial words and plurals work; accents fail (M5) |
| Product page (gallery, zoom, accordion, related, recently viewed) | ✅ Pass | Zoom viewer keeps focus inside, has arrow keys, and Escape returns focus |
| Quick view | ✅ Pass | Add to bag works from it |
| Bag (add, remove, one-of-one limit, totals, free-shipping threshold) | ⚠️ Partial | Logic is correct; wrong initial state (H2) |
| Checkout validation | ⚠️ Partial | Browser and server both validate; raw messages (M3) |
| Discount codes | ✅ Pass | Invalid, valid, case and whitespace, and turned-off codes all behave correctly |
| COD order placement | ✅ Pass | #1002 created in about 5 s (dev); bag cleared; item marked Sold |
| Order view security | ✅ Pass | No token or wrong token → 404 |
| Order tracking | ⚠️ Partial | Works; rejects "#1002" (M9); no information about which part was wrong |
| Sign in / sign up / sign out | ⚠️ Partial | Success paths work; every error path is mislabelled (H1) |
| Wishlist (save, persistence, unsave) | ✅ Pass | Persists after reload |
| Saved addresses (create, read, delete) | ✅ Pass | Prefills checkout |
| Newsletter | ✅ Pass | Blank is rejected; success message shown |
| Admin access control | ✅ Pass | Shopper sees a clear "can't open the admin" page; no data leaks |
| Admin product create, read, update, delete | ⚠️ Partial | Works and persists; bad defaults and invisible errors (M4, M8) |
| Admin coupons | ⚠️ Partial | Over-100% guard works; backwards dates accepted (M7) |
| Admin order status | ✅ Pass | Cancel restores stock to the storefront; history note saved |
| Console errors | ✅ Pass | None in the browser; one server deprecation warning (M12) |
| Broken images and assets | ✅ Pass | 0 across all pages |

## 5. Responsive testing results

Tested at 1440 × 900 (desktop), 768 × 1024 (tablet), 390 × 844 (mobile) and 320 × 640 (small mobile) on 12 key pages.

- **Horizontal overflow:** none at any width.
- **Layout:** the mobile header collapses to a menu button, a bottom tab bar appears, filters move into a full-screen "Filter and sort" drawer (Apply closes it and filters correctly), and the product gallery becomes a swipe strip. At 320 px everything still fits.
- **Tap targets:** controls are 44 px or larger (`min-h-11`). Only inline text links and breadcrumbs are 16–20 px tall, which is acceptable for inline links.
- **Smallest text:** 11 px (badges and meta labels).
- **Reduced motion:** with `prefers-reduced-motion: reduce`, the announcement ticker stops animating. ✅
- **Screenshots:** `tablet-*.png`, `mobile-*.png`, `small-*.png`, `mobile-menu.png`, `mobile-filters.png`

## 6. Accessibility

**Strong points:**
- Skip link
- Visible 2 px focus ring on every element tabbed through
- Every form input has a label (0 unlabelled across storefront and admin)
- Logical tab order
- `aria-pressed` on save buttons
- Modal dialogs (photo viewer, quick view, mobile menu) move focus in and close with Escape
- Pause control on the ticker
- `role="alert"` on form errors
- Correct `autocomplete`/`inputMode` on checkout fields
- `lang="en-IN"`

**axe-core (WCAG 2.1 A/AA and best practice) findings:**

| Issue | Impact | Pages |
|---|---|---|
| Ticker `role="list"` contains `<ul>` (M11) | critical | All storefront pages |
| Colour contrast 4.38:1 on the olive 11 px badge (`#e8e4d9` on `#666b4c`; needs 4.5:1) | serious | Home |
| Heading jumps from h1 to h3 on product cards | moderate | `/shop`, `/search` |
| `role="status"` on a heading (`#results-heading`) | minor | `/search` |
| Admin pages | none | — |

**Manual findings:**
- Repeated "Remove" (bag) and "Turn off" (coupons) buttons have no item name, so screen-reader users hear identical buttons.
- The mobile menu button has no `aria-expanded`.
- Tab can escape the open mobile menu to the "Skip to content" link.
- On desktop, the closed `<dialog>` used for the inline filter panel still appears as a "dialog" to assistive tech.
- `only one<br>of these` on the home hero is read as "only oneof these".
- Policy and wishlist pages have no `<h1>` while loading or redirecting. The policy pages are 404s anyway (M10).

## 7. Recommended fixes, by impact

1. **Fix auth error handling (H1).** In `AuthForm.run()`, read `status` and `code` from the thrown error and pass them to `message()`, instead of always showing the network text. About a 5-line change that affects every shopper who mistypes a password.
2. **Don't render bag-dependent pages until the bag has loaded (H2).** Show the skeleton, never "empty", until `localStorage` has been read, and disable "Place order" until the quote arrives.
3. **Make validation messages human (M3, M4).** Add custom Zod messages ("Enter your full name"); render field errors next to each admin field with `aria-invalid` and `aria-describedby`; show every address-form error, not just the first.
4. **Return real 404s (M1, M2).** Call `notFound()` before any streaming boundary (or move `loading.tsx` below the dynamic segments), and have `proxy.ts` let unknown paths through to the 404 page instead of sign-in.
5. **Fix order-state copy (M6) and the tracker input (M9).** Both are small text or parsing changes on a customer-facing path.
6. **Admin guard rails (M7, M8, L5, L14).** Validate expiry ≥ start; default new products to Draft; add confirmation for permanent actions; allow deleting unused coupons.
7. **Accent-insensitive search (M5).**
8. **Accessibility clean-up (M11 and the a11y list).** Ticker roles, badge contrast, h2 for product-card headings, item names on repeated buttons, `aria-expanded` on the menu button.
9. **Write the store policies (M10)** in admin settings.
10. **Run the order-view queries one at a time (M12)** before upgrading `pg`.

## 8. Test data left in the dev database

| Item | State |
|---|---|
| Order **#1002** and its customer "QA Audit Guest" (`qa-audit+guest@example.com`) | **Cancelled**, stock released |
| Coupons `QAAUDIT10`, `QAAUDITDATES` | **Turned off** (the UI can't delete them) |
| Newsletter subscriber `qa-audit+newsletter@example.com` | Present |
| Test product "QA TEST product – delete me" | **Deleted** |
| Shopper's test address | Deleted |
| Shopper's wishlist | Emptied |

No real emails were sent: there's no `RESEND_API_KEY`, so emails are only written to the server log. No payments were made.

## 9. Score: 82 / 100

| Dimension | Weight | Score |
|---|---|---|
| Core functionality and data integrity | 30 | 27 |
| Security and access control | 15 | 15 |
| Error handling and messaging | 15 | 8 |
| Responsive and visual | 15 | 14 |
| Accessibility | 15 | 12 |
| Edge cases and admin robustness | 10 | 6 |
| **Total** | **100** | **82** |

---

## 10. Follow-up (19 Nov 2026): fixes and extra testing

### "4th point": tested store settings, photo upload and CSV import

| Area | Result |
|---|---|
| Store settings: announcement bar, shipping charge, homepage section toggle | ✅ Each saves, persists after reload, shows on the storefront, and was restored afterwards |
| Settings validation | ✅ Bad values rejected (messages were raw Zod text; now fixed, see M3) |
| Product photo upload | ✅ JPEG uploads, persists after save and reload, with reorder and remove controls. A fake image is rejected with the browser's raw "The source image could not be decoded." (Low, not fixed) |
| CSV import | ✅ Empty file, bad rows (row-by-row messages) and valid rows (imported as drafts with every field correct, including a quoted comma). A `=HYPERLINK()` title imports as plain text (harmless on the page). "Imported 1 products" grammar fixed. `-5` now says "price can't be negative" |

### Fixes, all verified in the browser

| ID | Fix | Verified |
|---|---|---|
| H2 | `useCart` reports `ready`; the bag and checkout show a loading state until `localStorage` is read; checkout uses only a quote for the exact bag (stale empty-bag ₹0 quotes are dropped); the submit button is disabled while repricing; applying a coupon keeps the typed address | `/cart`: skeleton then items, never "empty". `/checkout`: "Loading your order…" then the real total, never ₹0 |
| M1 | Shared `loading.tsx` replaced by per-route ones; products and collections check existence in a segment layout (above their loading boundary); orders and policies have no loading file; new branded `(store)/not-found.tsx` | Missing product, collection, policy and order all return **HTTP 404** with the store header |
| M2 | `proxy.ts` sends unknown first segments to the 404 page instead of auth; catch-all `(store)/[...missing]` | `/does-not-exist`, `/shpo` → 404 page, not sign-in |
| M3 | Shared friendly field schemas (`lib/validation/fields.ts`) for checkout, saved address, shipping settings, product and import; the address form shows per-field errors and keeps typed values | All seven checkout fields show plain-English messages; settings say "Shipping charge can't be negative." |
| M4 | Product editor: red border and message under every failing field (price, original price, condition, photos, each size row, measurements), "Fix the N highlighted fields."; submits without React's form reset (selects no longer jump back to "Choose…") | 4 bad fields, 4 red borders, 4 messages |
| M5 | Migration `0008`: immutable `app.fold()` (Latin accent folding) feeds the `search` column; `searchTerms()` folds the same way; tests keep the two character maps identical | `stussy`, `Stüssy`, `STUSSY` each find 1 piece |
| M6 | Order page: no "pay in cash" on closed orders, plus "This order was cancelled. Nothing is owed."; admin payment line explains COD state; dashboard "today" and 30-day sales exclude cancelled, returned and refunded COD orders | #1002 and #1003 read correctly; "Sales today" ₹1,549 → ₹0 on cancel |
| M7 | Coupon expiry before start is rejected; the list shows start and end dates | "The expiry date is before the start date…" |
| M8 | New products default to Draft; publishing with no photo is refused | Default "Draft"; publish without a photo blocked, draft saves |
| M9 | Tracker strips a leading `#` | `#1003`, ` # 1003 `, `1003` all found |
| M10 | Drafted shipping, returns, privacy and terms policies saved in admin settings; policy pages and product excerpt now split paragraphs on `\r\n` | All four `/policies/*` return 200, with footer links and the product-page link |
| M11 | Ticker: removed invalid `role="list"` wrapper; the region is labelled "Announcements" | axe: `aria-required-children` gone on every page |
| M12 | `queuedSql()` helper shared by `withContext` and the signed-link order view | No `pg` deprecation warning when placing and viewing an order |

### Google-only sign-in

- `/auth/sign-in` shows only "Continue with Google". `/auth/sign-up`, `/auth/forgot-password` and `/auth/verify-email` redirect to it, keeping `redirectTo`. A failed Google return shows a message.
- The server blocks the email and password endpoints (`sign-in/email`, `sign-up/email`, email OTP, password reset → 404). Sessions, sign-out and the Google flow are unaffected; the button reaches accounts.google.com.
- The store's real owner account already uses Google. The two `@example.test` test accounts use passwords and **can no longer sign in**.

### Checks
`npm run typecheck` ✅ · `npm test` 113/113 ✅ (new: fold map sync, accent folding, PGlite search) · `npm run build` ✅ · migration `0008` applied to the Neon `dev` branch.
