-- Row-level security for the app_user role.
--
-- Three kinds of access:
--   storefront: anyone browsing a store sees its active storefront and published catalogue
--   customer:   a signed-in shopper sees only their own profile, addresses, wishlist and orders
--   staff:      a store's members manage that store's data; platform admins manage any store
--
-- Owner-role service code (checkout, webhooks, jobs) is not subject to these
-- policies and must filter by store_id itself.

-- Enable RLS on every table. The owner role keeps BYPASSRLS for service code;
-- requests that should be policed switch to app_user first.
do $$
declare t text;
begin
  foreach t in array array[
    'platform_admins', 'stores', 'store_members', 'store_settings', 'store_payment_configs',
    'categories', 'collections', 'products', 'product_collections', 'product_images',
    'product_variants', 'customers', 'customer_addresses', 'wishlist_items',
    'newsletter_subscribers', 'coupons', 'coupon_products', 'orders', 'order_items',
    'order_events', 'payments', 'refunds', 'webhook_events', 'shipments',
    'inventory_movements', 'notification_outbox'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ─── Table privileges for app_user ──────────────────────────────────────────
-- Privileges decide which statements app_user may run at all; policies then
-- decide which rows. Tables not listed here (payment configs, webhook events,
-- the notification outbox) are owner-only.

grant select on public.platform_admins to app_user;
grant select, update on public.stores to app_user;
grant select, insert, update, delete on public.store_members to app_user;
grant select, update on public.store_settings to app_user;
grant select, insert, update, delete on
  public.categories, public.collections, public.products, public.product_collections,
  public.product_images, public.coupons, public.coupon_products, public.shipments
  to app_user;
-- Stock columns change only through the inventory functions (migration 0003).
grant select, insert, delete on public.product_variants to app_user;
grant update (size, sku, price_override, position) on public.product_variants to app_user;
grant select, insert, update on public.customers to app_user;
grant select, insert, update, delete on public.customer_addresses, public.wishlist_items to app_user;
grant insert on public.newsletter_subscribers to app_user;
grant select on public.newsletter_subscribers to app_user;
grant select, update (status, notes, updated_at) on public.orders to app_user;
grant select on public.order_items, public.payments, public.refunds, public.inventory_movements to app_user;
grant select, insert on public.order_events to app_user;

-- ─── Platform ───────────────────────────────────────────────────────────────

create policy platform_admins_self on public.platform_admins for select to app_user
  using (user_id = (select app.current_user_id()));

-- ─── Stores ─────────────────────────────────────────────────────────────────

create policy stores_public on public.stores for select to app_user
  using (status = 'active' or (select app.is_store_staff(id)));
create policy stores_owner_update on public.stores for update to app_user
  using ((select app.is_store_owner(id)))
  with check ((select app.is_store_owner(id)));

create policy store_members_staff_read on public.store_members for select to app_user
  using ((select app.is_store_staff(store_id)) or user_id = (select app.current_user_id()));
create policy store_members_owner_write on public.store_members for insert to app_user
  with check ((select app.is_store_owner(store_id)));
create policy store_members_owner_update on public.store_members for update to app_user
  using ((select app.is_store_owner(store_id)))
  with check ((select app.is_store_owner(store_id)));
create policy store_members_owner_delete on public.store_members for delete to app_user
  using ((select app.is_store_owner(store_id)));

create policy store_settings_public on public.store_settings for select to app_user
  using (
    exists (select 1 from public.stores s where s.id = store_id and s.status = 'active')
    or (select app.is_store_staff(store_id))
  );
create policy store_settings_owner_update on public.store_settings for update to app_user
  using ((select app.is_store_owner(store_id)))
  with check ((select app.is_store_owner(store_id)));

-- ─── Catalogue: public read within the current store, staff manage ──────────

create policy categories_public on public.categories for select to app_user
  using (store_id = (select app.current_store_id()) or (select app.is_store_staff(store_id)));
create policy collections_public on public.collections for select to app_user
  using (store_id = (select app.current_store_id()) or (select app.is_store_staff(store_id)));
create policy products_public on public.products for select to app_user
  using (
    (store_id = (select app.current_store_id()) and status = 'published')
    or (select app.is_store_staff(store_id))
  );
create policy product_collections_public on public.product_collections for select to app_user
  using (store_id = (select app.current_store_id()) or (select app.is_store_staff(store_id)));
create policy product_images_public on public.product_images for select to app_user
  using (store_id = (select app.current_store_id()) or (select app.is_store_staff(store_id)));
create policy product_variants_public on public.product_variants for select to app_user
  using (store_id = (select app.current_store_id()) or (select app.is_store_staff(store_id)));

do $$
declare t text;
begin
  foreach t in array array[
    'categories', 'collections', 'products', 'product_collections', 'product_images',
    'coupons', 'coupon_products', 'shipments'
  ] loop
    execute format(
      'create policy %I on public.%I for insert to app_user with check ((select app.is_store_staff(store_id)))',
      t || '_staff_insert', t);
    execute format(
      'create policy %I on public.%I for update to app_user using ((select app.is_store_staff(store_id))) with check ((select app.is_store_staff(store_id)))',
      t || '_staff_update', t);
    execute format(
      'create policy %I on public.%I for delete to app_user using ((select app.is_store_staff(store_id)))',
      t || '_staff_delete', t);
  end loop;
end $$;

create policy product_variants_staff_insert on public.product_variants for insert to app_user
  with check ((select app.is_store_staff(store_id)));
create policy product_variants_staff_update on public.product_variants for update to app_user
  using ((select app.is_store_staff(store_id)))
  with check ((select app.is_store_staff(store_id)));
create policy product_variants_staff_delete on public.product_variants for delete to app_user
  using ((select app.is_store_staff(store_id)));

-- Coupons and shipments are not public: staff read them; checkout validates
-- coupons server-side, and customers read shipments through their orders.
create policy coupons_staff_read on public.coupons for select to app_user
  using ((select app.is_store_staff(store_id)));
create policy coupon_products_staff_read on public.coupon_products for select to app_user
  using ((select app.is_store_staff(store_id)));

-- ─── Customers: own records within the current store, staff read all ────────

create or replace function app.is_own_customer(target uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.customers c
    where c.id = target
      and c.user_id = app.current_user_id()
      and c.store_id = app.current_store_id()
  )
$$;
revoke all on function app.is_own_customer(uuid) from public;
grant execute on function app.is_own_customer(uuid) to app_user;

create policy customers_self_or_staff on public.customers for select to app_user
  using (
    (user_id = (select app.current_user_id()) and store_id = (select app.current_store_id()))
    or (select app.is_store_staff(store_id))
  );
create policy customers_self_insert on public.customers for insert to app_user
  with check (user_id = (select app.current_user_id()) and store_id = (select app.current_store_id()));
create policy customers_self_update on public.customers for update to app_user
  using (user_id = (select app.current_user_id()) and store_id = (select app.current_store_id()))
  with check (user_id = (select app.current_user_id()) and store_id = (select app.current_store_id()));

create policy customer_addresses_own on public.customer_addresses for all to app_user
  using ((select app.is_own_customer(customer_id)))
  with check ((select app.is_own_customer(customer_id)) and store_id = (select app.current_store_id()));
create policy customer_addresses_staff_read on public.customer_addresses for select to app_user
  using ((select app.is_store_staff(store_id)));

create policy wishlist_items_own on public.wishlist_items for all to app_user
  using ((select app.is_own_customer(customer_id)))
  with check ((select app.is_own_customer(customer_id)) and store_id = (select app.current_store_id()));

create policy newsletter_signup on public.newsletter_subscribers for insert to app_user
  with check (store_id = (select app.current_store_id()));
create policy newsletter_staff_read on public.newsletter_subscribers for select to app_user
  using ((select app.is_store_staff(store_id)));

-- ─── Orders: customers read their own, staff read and progress them ─────────

create policy orders_customer_or_staff on public.orders for select to app_user
  using ((select app.is_own_customer(customer_id)) or (select app.is_store_staff(store_id)));
create policy orders_staff_update on public.orders for update to app_user
  using ((select app.is_store_staff(store_id)))
  with check ((select app.is_store_staff(store_id)));

create or replace function app.can_read_order(target uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.orders o
    where o.id = target and (app.is_own_customer(o.customer_id) or app.is_store_staff(o.store_id))
  )
$$;
revoke all on function app.can_read_order(uuid) from public;
grant execute on function app.can_read_order(uuid) to app_user;

create policy order_items_read on public.order_items for select to app_user
  using ((select app.can_read_order(order_id)));
create policy order_events_read on public.order_events for select to app_user
  using ((select app.can_read_order(order_id)));
create policy order_events_staff_insert on public.order_events for insert to app_user
  with check ((select app.is_store_staff(store_id)) and actor_user_id = (select app.current_user_id()));
create policy shipments_customer_read on public.shipments for select to app_user
  using ((select app.can_read_order(order_id)));

create policy payments_staff_read on public.payments for select to app_user
  using ((select app.is_store_staff(store_id)));
create policy refunds_staff_read on public.refunds for select to app_user
  using ((select app.is_store_staff(store_id)));
create policy inventory_movements_staff_read on public.inventory_movements for select to app_user
  using ((select app.is_store_staff(store_id)));
