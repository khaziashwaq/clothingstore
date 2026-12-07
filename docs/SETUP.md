# Thrift platform: setup and operations

A multi-store commerce platform for thrift and vintage sellers. Each store has its
own address, branding, catalogue, customers, orders, inventory and payment keys.

Stack: Next.js 16 (App Router) on Vercel, Neon (Postgres, Managed Auth, Object
Storage), Razorpay. Neon project `thrift` (`blue-fog-30995920`, aws-ap-southeast-1).

## What works, and what needs credentials

| Area | State |
| --- | --- |
| Storefront: home, shop with filters, product, collections, policies, bag, wishlist, account, order tracking | Working |
| Sign-up, sign-in, password reset (email codes) | Working on Neon's shared mail server; production needs custom SMTP |
| Checkout with cash on delivery | Working, verified end to end |
| Checkout with Razorpay (UPI, cards, net banking, wallets) | Built and unit tested; **not verified** until a store saves Razorpay test keys |
| Inventory: holds, sales, releases, restocks, audit log, no overselling | Working; concurrency tested on Postgres |
| Admin: overview, products, photo uploads, orders, customers, coupons, collections, settings, CSV import | Working |
| Order emails (confirmation, new order alert, shipped, delivered, cancelled) | Built and tested; **sends nothing until** `RESEND_API_KEY` and `EMAIL_FROM` are set. In production without them, emails stay queued |
| Shiprocket | **Not built.** Staff record courier and tracking number by hand |
| Platform admin screens | **Not built.** Stores are created with the commands below |

## Environment variables

Neon writes its variables to `.env.local` (`npx neon deploy`, `npx neon checkout <branch>`).
Never commit `.env.local`.

| Variable | Source | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Neon | Pooled connection for the app |
| `DATABASE_URL_UNPOOLED` | Neon | Direct connection for migrations and scripts |
| `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL` | Neon | Managed Auth |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION` | Neon | The `uploads` bucket (product photos, logos) |
| `NEON_BRANCH`, `NEON_BRANCH_ID`, `NEON_REALTIME_*`, `NEON_FUNCTION_HOST_SUFFIX` | Neon | Branch info; Realtime and Functions are declared but unused so far |
| `NEON_AUTH_COOKIE_SECRET` | You: `openssl rand -base64 32` | Session cookie cache |
| `PAYMENT_SECRETS_KEY` | You: `openssl rand -base64 32` | Encrypts each store's Razorpay secrets. **Losing it means re-entering every store's keys** |
| `APP_SECRET` | You: `openssl rand -base64 32` | Signs guest order links |
| `CRON_SECRET` | You: `openssl rand -hex 24` | Protects both scheduled job routes |
| `PLATFORM_DOMAIN` | You | Stores live at `<slug>.<PLATFORM_DOMAIN>` (defaults to `localhost`) |
| `DEV_STORE_SLUG` | You, development only | Store shown on plain `localhost` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Resend | Sends order emails, e.g. `EMAIL_FROM="Orders <orders@yourplatform.com>"` from a verified domain |

## Database

Migrations are plain SQL in `db/migrations`, applied in order and recorded in `schema_migrations`:

```bash
npm run db:migrate            # uses DATABASE_URL_UNPOOLED
```

Work on a Neon branch, not production: `npx neon checkout dev --create`, migrate, test,
then apply to production. Tenant isolation is enforced by row-level security: storefront
and admin queries run as the `app_user` role with `app.store_id` and `app.user_id` set per
transaction (`lib/server/context.ts`). Checkout, webhooks and jobs run as the owner role in
`lib/commerce/checkout-core.ts` and always filter by store.

## Onboarding a store

1. `npm run store:create -- --slug rewear --name "ReWear Studio" --theme vintage_editorial`
2. Point DNS for `rewear.<PLATFORM_DOMAIN>` (or a wildcard) at the deployment.
3. Trust the address in Neon Auth: `npx neon neon-auth domain add https://rewear.<PLATFORM_DOMAIN>`
4. The owner signs up at `https://rewear.<PLATFORM_DOMAIN>/auth/sign-up`, then:
   `npm run store:add-member -- --store rewear --email owner@example.com --role owner`
5. The owner opens `/admin/settings`: branding, policies, shipping, Razorpay keys, then
   sets the store to Open.

Custom domains: set `stores.custom_domain` (lower case), add the domain in Vercel, and trust
it in Neon Auth.

## Razorpay, per store

In `/admin/settings`, the owner saves the key ID, key secret and webhook secret (test keys
first). In the Razorpay dashboard they add a webhook to
`https://<store address>/api/webhooks/razorpay/<store id>` (shown on the settings page) for
`payment.captured`, `payment.failed`, `order.paid`, `refund.processed`, `refund.failed`.
Payment success is accepted only from a signature verified on the server or a signed webhook.

## Scheduled jobs

Scheduled jobs are disabled so the app can deploy on Vercel Hobby. Until a scheduler
is configured, abandoned checkout reservations are not automatically released and
queued order emails are not sent.

To enable them, use Vercel Pro or an external scheduler to send GET requests with
`Authorization: Bearer <CRON_SECRET>` to:

- `/api/cron/expire-reservations` every 5 minutes, to return abandoned checkouts' stock to sale.
- `/api/cron/send-notifications` every minute, to send queued emails, retrying up to 5 times.

## Tests

```bash
npm test                  # offline: schema, isolation, inventory, checkout, pricing, parsers (PGlite)
npm run test:integration  # real concurrency against DATABASE_URL_UNPOOLED (use a dev branch)
npm run typecheck && npm run build
```
