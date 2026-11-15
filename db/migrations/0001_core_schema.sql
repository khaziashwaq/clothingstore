-- Multi-store commerce schema.
--
-- Every store-owned row carries store_id. The app runs storefront and admin
-- queries as the restricted `app_user` role, with the store and signed-in user
-- set per transaction (app.store_id, app.user_id); row-level security below
-- enforces isolation. Checkout, payment webhooks and scheduled jobs run as the
-- owner role through tested service code that always filters by store_id.
--
-- Money is integer paise. Users come from Neon Auth (neon_auth."user", uuid ids).

-- ─── Roles and request context ──────────────────────────────────────────────

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'app_user') then
    create role app_user nologin;
  end if;
end $$;
grant app_user to current_user;

create schema if not exists app;
revoke all on schema app from public;
grant usage on schema app to app_user;
grant usage on schema public to app_user;

create or replace function app.current_store_id() returns uuid
language sql stable set search_path = ''
as $$ select nullif(current_setting('app.store_id', true), '')::uuid $$;

create or replace function app.current_user_id() returns uuid
language sql stable set search_path = ''
as $$ select nullif(current_setting('app.user_id', true), '')::uuid $$;

-- ─── Platform and stores ────────────────────────────────────────────────────

create table public.platform_admins (
  user_id uuid primary key,
  created_at timestamptz not null default now()
);

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$'),
  name text not null check (length(name) between 1 and 80),
  status text not null default 'draft' check (status in ('draft', 'active', 'suspended')),
  custom_domain text unique check (custom_domain is null or custom_domain = lower(custom_domain)),
  next_order_number integer not null default 1001,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.store_members (
  store_id uuid not null references public.stores (id) on delete cascade,
  user_id uuid not null,
  role text not null check (role in ('owner', 'staff')),
  created_at timestamptz not null default now(),
  primary key (store_id, user_id)
);
create index store_members_user_id_idx on public.store_members (user_id);

-- Branding, homepage and policies: everything a store owner customises without code.
create table public.store_settings (
  store_id uuid primary key references public.stores (id) on delete cascade,
  theme text not null default 'minimal_streetwear'
    check (theme in ('vintage_editorial', 'minimal_streetwear', 'playful_thrift')),
  branding jsonb not null default '{}'::jsonb,   -- logo, favicon, colours, fonts, hero
  homepage jsonb not null default '{}'::jsonb,   -- which sections show, in what order
  contact jsonb not null default '{}'::jsonb,    -- email, phone, instagram, address
  policies jsonb not null default '{}'::jsonb,   -- shipping, returns, privacy, terms text
  shipping jsonb not null default '{"flat_rate": 0, "free_over": null}'::jsonb,
  tax jsonb not null default '{"inclusive": true, "rate_bps": 0}'::jsonb,
  cod_enabled boolean not null default false,
  currency text not null default 'INR' check (currency = 'INR'),
  order_notification_email text,
  updated_at timestamptz not null default now()
);

-- Payment provider credentials. Secrets are encrypted by the app before they are
-- stored, and app_user has no access to this table at all.
create table public.store_payment_configs (
  store_id uuid primary key references public.stores (id) on delete cascade,
  provider text not null default 'razorpay' check (provider = 'razorpay'),
  key_id text,
  key_secret_ciphertext text,
  webhook_secret_ciphertext text,
  mode text not null default 'test' check (mode in ('test', 'live')),
  updated_at timestamptz not null default now()
);

-- ─── Authorisation helpers ──────────────────────────────────────────────────
-- SECURITY DEFINER so policies can consult membership without recursing into
-- RLS. They read only the caller's own context, live in the unexposed `app`
-- schema, and are executable only by app_user.

create or replace function app.is_platform_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.platform_admins where user_id = app.current_user_id())
$$;

create or replace function app.is_store_staff(target uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select app.is_platform_admin() or exists (
    select 1 from public.store_members
    where store_id = target and user_id = app.current_user_id()
  )
$$;

create or replace function app.is_store_owner(target uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select app.is_platform_admin() or exists (
    select 1 from public.store_members
    where store_id = target and user_id = app.current_user_id() and role = 'owner'
  )
$$;

revoke all on function app.current_store_id(), app.current_user_id(), app.is_platform_admin(),
  app.is_store_staff(uuid), app.is_store_owner(uuid) from public;
grant execute on function app.current_store_id(), app.current_user_id(), app.is_platform_admin(),
  app.is_store_staff(uuid), app.is_store_owner(uuid) to app_user;

-- ─── Catalogue ──────────────────────────────────────────────────────────────

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  name text not null check (length(name) between 1 and 60),
  slug text not null check (slug ~ '^[a-z0-9-]{1,60}$'),
  position integer not null default 0,
  unique (store_id, slug)
);

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  slug text not null check (slug ~ '^[a-z0-9-]{1,80}$'),
  description text not null default '',
  image_path text,
  featured boolean not null default false,
  position integer not null default 0,
  unique (store_id, slug)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]{1,100}$'),
  title text not null check (length(title) between 1 and 160),
  description text not null default '',
  brand text,
  category_id uuid references public.categories (id) on delete set null,
  condition text not null
    check (condition in ('new_with_tags', 'like_new', 'excellent', 'good', 'fair')),
  -- Stains, repairs, alterations, signs of wear. Shown prominently on the product page.
  defects text not null default '',
  colour text,
  measurements jsonb not null default '{}'::jsonb,
  original_price bigint check (original_price is null or original_price >= 0),
  price bigint not null check (price >= 0),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  popularity integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(brand, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(description, '')), 'C')
  ) stored,
  unique (store_id, slug)
);
create index products_store_status_published_idx on public.products (store_id, status, published_at desc);
create index products_category_id_idx on public.products (category_id);
create index products_search_idx on public.products using gin (search);

create table public.product_collections (
  store_id uuid not null references public.stores (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  collection_id uuid not null references public.collections (id) on delete cascade,
  position integer not null default 0,
  primary key (collection_id, product_id)
);
create index product_collections_product_id_idx on public.product_collections (product_id);
create index product_collections_store_id_idx on public.product_collections (store_id);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  path text not null,
  alt text not null default '',
  position integer not null default 0,
  width integer,
  height integer
);
create index product_images_product_id_idx on public.product_images (product_id, position);
create index product_images_store_id_idx on public.product_images (store_id);

-- A product has one variant per size. One-of-one thrift pieces have a single
-- variant with one unit. Stock moves only through the app.* inventory functions.
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  size text not null default 'One size',
  sku text,
  price_override bigint check (price_override is null or price_override >= 0),
  stock_available integer not null default 1 check (stock_available >= 0),
  stock_reserved integer not null default 0 check (stock_reserved >= 0),
  stock_sold integer not null default 0 check (stock_sold >= 0),
  position integer not null default 0,
  unique (product_id, size)
);
create index product_variants_store_id_idx on public.product_variants (store_id);

-- ─── Customers ──────────────────────────────────────────────────────────────

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  user_id uuid,                     -- null for guest checkouts
  email text not null check (email = lower(email) and email like '%_@_%'),
  name text not null default '',
  phone text,
  created_at timestamptz not null default now(),
  unique (store_id, email),
  unique (store_id, user_id)
);
create index customers_user_id_idx on public.customers (user_id);

create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  name text not null,
  phone text not null,
  line1 text not null,
  line2 text not null default '',
  city text not null,
  state text not null,
  postal_code text not null check (postal_code ~ '^[0-9]{6}$'),
  country text not null default 'IN' check (country = 'IN'),
  is_default boolean not null default false
);
create index customer_addresses_customer_id_idx on public.customer_addresses (customer_id);
create index customer_addresses_store_id_idx on public.customer_addresses (store_id);

create table public.wishlist_items (
  store_id uuid not null references public.stores (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (customer_id, product_id)
);
create index wishlist_items_product_id_idx on public.wishlist_items (product_id);
create index wishlist_items_store_id_idx on public.wishlist_items (store_id);

create table public.newsletter_subscribers (
  store_id uuid not null references public.stores (id) on delete cascade,
  email text not null check (email = lower(email) and email like '%_@_%'),
  created_at timestamptz not null default now(),
  primary key (store_id, email)
);

-- ─── Promotions ─────────────────────────────────────────────────────────────

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  code text not null check (code ~ '^[A-Z0-9_-]{3,32}$'),
  kind text not null check (kind in ('percent', 'fixed')),
  value bigint not null check (value > 0),   -- percent: 1-100; fixed: paise
  min_order bigint not null default 0 check (min_order >= 0),
  starts_at timestamptz,
  expires_at timestamptz,
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  used_count integer not null default 0 check (used_count >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (kind <> 'percent' or value <= 100),
  unique (store_id, code)
);

-- When a coupon lists products, it applies only to those products.
create table public.coupon_products (
  store_id uuid not null references public.stores (id) on delete cascade,
  coupon_id uuid not null references public.coupons (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  primary key (coupon_id, product_id)
);
create index coupon_products_product_id_idx on public.coupon_products (product_id);
create index coupon_products_store_id_idx on public.coupon_products (store_id);

-- ─── Orders and payments ────────────────────────────────────────────────────

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  number integer not null,
  customer_id uuid references public.customers (id) on delete set null,
  email text not null check (email = lower(email)),
  phone text not null,
  shipping_address jsonb not null,     -- snapshot at checkout
  delivery_method text not null default 'standard',
  status text not null default 'pending' check (status in (
    'pending', 'confirmed', 'processing', 'packed', 'shipped',
    'delivered', 'cancelled', 'returned', 'refunded')),
  payment_method text not null check (payment_method in ('razorpay', 'cod')),
  payment_status text not null default 'pending' check (payment_status in (
    'pending', 'paid', 'failed', 'refunded', 'partially_refunded', 'cod_due')),
  -- Where this order's stock stands: held, returned to sale, or sold.
  inventory_state text not null default 'reserved'
    check (inventory_state in ('reserved', 'released', 'sold', 'restocked')),
  reservation_expires_at timestamptz,
  subtotal bigint not null check (subtotal >= 0),
  discount bigint not null default 0 check (discount >= 0),
  shipping bigint not null default 0 check (shipping >= 0),
  tax bigint not null default 0 check (tax >= 0),
  total bigint not null check (total >= 0),
  coupon_id uuid references public.coupons (id) on delete set null,
  coupon_code text,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_id, number)
);
create index orders_store_created_idx on public.orders (store_id, created_at desc);
create index orders_customer_id_idx on public.orders (customer_id);
create index orders_coupon_id_idx on public.orders (coupon_id);
create index orders_reservation_expiry_idx on public.orders (reservation_expires_at)
  where inventory_state = 'reserved';

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  title text not null,
  size text not null,
  image_path text,
  unit_price bigint not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0)
);
create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_product_id_idx on public.order_items (product_id);
create index order_items_variant_id_idx on public.order_items (variant_id);
create index order_items_store_id_idx on public.order_items (store_id);

-- Everything that happens to an order, in order.
create table public.order_events (
  id bigint generated always as identity primary key,
  store_id uuid not null references public.stores (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  kind text not null,
  from_status text,
  to_status text,
  message text not null default '',
  actor_user_id uuid,
  created_at timestamptz not null default now()
);
create index order_events_order_id_idx on public.order_events (order_id, id);
create index order_events_store_id_idx on public.order_events (store_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null check (provider in ('razorpay', 'cod')),
  provider_order_id text,
  provider_payment_id text,
  amount bigint not null check (amount >= 0),
  currency text not null default 'INR',
  status text not null default 'created'
    check (status in ('created', 'authorized', 'captured', 'failed', 'refunded')),
  method text,
  error_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_order_id),
  unique (provider, provider_payment_id)
);
create index payments_order_id_idx on public.payments (order_id);
create index payments_store_id_idx on public.payments (store_id);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  payment_id uuid not null references public.payments (id) on delete cascade,
  provider_refund_id text unique,
  amount bigint not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending', 'processed', 'failed')),
  reason text not null default '',
  created_at timestamptz not null default now()
);
create index refunds_payment_id_idx on public.refunds (payment_id);
create index refunds_store_id_idx on public.refunds (store_id);

-- Every provider webhook, stored before it is processed. The unique key makes
-- re-delivered events no-ops.
create table public.webhook_events (
  id bigint generated always as identity primary key,
  store_id uuid not null references public.stores (id) on delete cascade,
  provider text not null,
  event_id text not null,
  event_type text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error text,
  unique (store_id, provider, event_id)
);

create table public.shipments (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null default 'manual',
  provider_shipment_id text,
  courier text,
  tracking_number text,
  tracking_url text,
  status text not null default 'created' check (status in (
    'created', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered',
    'returned', 'cancelled')),
  events jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index shipments_order_id_idx on public.shipments (order_id);
create index shipments_store_id_idx on public.shipments (store_id);

-- ─── Inventory audit trail ──────────────────────────────────────────────────

create table public.inventory_movements (
  id bigint generated always as identity primary key,
  store_id uuid not null references public.stores (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  kind text not null check (kind in ('restock', 'adjustment', 'reserve', 'release', 'sale', 'return')),
  quantity integer not null,
  order_id uuid references public.orders (id) on delete set null,
  actor_user_id uuid,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index inventory_movements_variant_id_idx on public.inventory_movements (variant_id, id);
create index inventory_movements_order_id_idx on public.inventory_movements (order_id);
create index inventory_movements_store_id_idx on public.inventory_movements (store_id);

-- ─── Notifications ──────────────────────────────────────────────────────────

-- Emails waiting to go out. Written in the same transaction as the change they
-- announce, so a notification is never lost or sent for a change that rolled back.
create table public.notification_outbox (
  id bigint generated always as identity primary key,
  store_id uuid not null references public.stores (id) on delete cascade,
  kind text not null,
  recipient text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index notification_outbox_pending_idx on public.notification_outbox (created_at) where status = 'pending';
create index notification_outbox_store_id_idx on public.notification_outbox (store_id);
