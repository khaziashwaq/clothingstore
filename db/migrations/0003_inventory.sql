-- Inventory: every stock change happens here, atomically, with an audit row.
--
-- Stock for a variant is split three ways: available (can be bought), reserved
-- (held by an unpaid checkout) and sold. A conditional UPDATE moves units between
-- them, so two checkouts racing for the last unit cannot both win: the second
-- UPDATE waits on the first's row lock, then re-checks `stock_available >= qty`
-- against the committed value and matches no row.
--
-- An order's `inventory_state` records where its stock stands, and every function
-- below moves it from one exact state to the next. Repeating a call (a retried
-- request, a re-delivered webhook) finds the order already moved and does nothing.
--
-- These run as the owner role from service code; app_user cannot execute them.

-- Holds stock for every item of a new order. Raises 'out_of_stock' (SQLSTATE
-- P0001, DETAIL = variant id) if any item is short, which aborts the caller's
-- transaction, so a partly reserved order is never left behind.
create or replace function app.reserve_order(p_order uuid) returns void
language plpgsql set search_path = ''
as $$
declare
  item record;
begin
  -- Lock in a fixed order so two checkouts sharing variants cannot deadlock.
  for item in
    select i.store_id, i.variant_id, sum(i.quantity)::int as quantity
    from public.order_items i
    where i.order_id = p_order
    group by i.store_id, i.variant_id
    order by i.variant_id
  loop
    update public.product_variants
       set stock_available = stock_available - item.quantity,
           stock_reserved = stock_reserved + item.quantity
     where id = item.variant_id
       and store_id = item.store_id
       and stock_available >= item.quantity;
    if not found then
      raise exception 'out_of_stock' using errcode = 'P0001', detail = item.variant_id::text;
    end if;
    insert into public.inventory_movements (store_id, variant_id, kind, quantity, order_id)
    values (item.store_id, item.variant_id, 'reserve', item.quantity, p_order);
  end loop;
end $$;

-- Turns a paid order's stock into sold stock. Returns:
--   'sold'         stock moved from reserved to sold
--   'already_sold' the order was already settled; nothing changed
--   'unavailable'  the reservation had lapsed and the items have since been
--                  bought by someone else; nothing changed, the payment needs refunding
create or replace function app.settle_order_sale(p_order uuid) returns text
language plpgsql set search_path = ''
as $$
declare
  state text;
  item record;
begin
  select inventory_state into state from public.orders where id = p_order for update;
  if state is null then
    raise exception 'order_not_found' using errcode = 'P0002';
  end if;
  if state in ('sold', 'restocked') then
    return 'already_sold';
  end if;

  if state = 'reserved' then
    for item in
      select i.store_id, i.variant_id, sum(i.quantity)::int as quantity
      from public.order_items i where i.order_id = p_order
      group by i.store_id, i.variant_id order by i.variant_id
    loop
      update public.product_variants
         set stock_reserved = stock_reserved - item.quantity,
             stock_sold = stock_sold + item.quantity
       where id = item.variant_id and store_id = item.store_id;
      insert into public.inventory_movements (store_id, variant_id, kind, quantity, order_id)
      values (item.store_id, item.variant_id, 'sale', item.quantity, p_order);
    end loop;
  else
    -- 'released': the hold lapsed before payment arrived. Sell from available
    -- stock if it is all still there; otherwise undo and report.
    begin
      for item in
        select i.store_id, i.variant_id, sum(i.quantity)::int as quantity
        from public.order_items i where i.order_id = p_order
        group by i.store_id, i.variant_id order by i.variant_id
      loop
        update public.product_variants
           set stock_available = stock_available - item.quantity,
               stock_sold = stock_sold + item.quantity
         where id = item.variant_id and store_id = item.store_id
           and stock_available >= item.quantity;
        if not found then
          raise exception 'out_of_stock' using errcode = 'P0001';
        end if;
        insert into public.inventory_movements (store_id, variant_id, kind, quantity, order_id, note)
        values (item.store_id, item.variant_id, 'sale', item.quantity, p_order, 'paid after the hold lapsed');
      end loop;
    exception when sqlstate 'P0001' then
      return 'unavailable';
    end;
  end if;

  update public.orders set inventory_state = 'sold', updated_at = now() where id = p_order;
  return 'sold';
end $$;

-- Returns a still-held order's stock to sale (failed or abandoned checkout,
-- cancellation before payment). Returns false if there was no hold to release.
create or replace function app.release_order(p_order uuid, p_note text default '') returns boolean
language plpgsql set search_path = ''
as $$
declare
  item record;
begin
  update public.orders set inventory_state = 'released', updated_at = now()
   where id = p_order and inventory_state = 'reserved';
  if not found then
    return false;
  end if;
  for item in
    select i.store_id, i.variant_id, sum(i.quantity)::int as quantity
    from public.order_items i where i.order_id = p_order
    group by i.store_id, i.variant_id order by i.variant_id
  loop
    update public.product_variants
       set stock_reserved = stock_reserved - item.quantity,
           stock_available = stock_available + item.quantity
     where id = item.variant_id and store_id = item.store_id;
    insert into public.inventory_movements (store_id, variant_id, kind, quantity, order_id, note)
    values (item.store_id, item.variant_id, 'release', item.quantity, p_order, p_note);
  end loop;
  return true;
end $$;

-- Puts a sold order's items back on sale (cancelled after payment, returned).
-- Returns false if the order's stock was not sold.
create or replace function app.restock_order(p_order uuid, p_note text default '') returns boolean
language plpgsql set search_path = ''
as $$
declare
  item record;
begin
  update public.orders set inventory_state = 'restocked', updated_at = now()
   where id = p_order and inventory_state = 'sold';
  if not found then
    return false;
  end if;
  for item in
    select i.store_id, i.variant_id, sum(i.quantity)::int as quantity
    from public.order_items i where i.order_id = p_order
    group by i.store_id, i.variant_id order by i.variant_id
  loop
    update public.product_variants
       set stock_sold = stock_sold - item.quantity,
           stock_available = stock_available + item.quantity
     where id = item.variant_id and store_id = item.store_id;
    insert into public.inventory_movements (store_id, variant_id, kind, quantity, order_id, note)
    values (item.store_id, item.variant_id, 'return', item.quantity, p_order, p_note);
  end loop;
  return true;
end $$;

-- Releases holds on online-payment orders whose checkout window has passed, and
-- cancels those orders. Safe to run from several workers at once: each order is
-- claimed with SKIP LOCKED. Returns how many orders were released.
create or replace function app.expire_reservations(p_now timestamptz default now(), p_limit int default 100)
returns integer
language plpgsql set search_path = ''
as $$
declare
  expired record;
  released integer := 0;
begin
  for expired in
    select id, store_id, status from public.orders
    where inventory_state = 'reserved'
      and payment_method = 'razorpay'
      and payment_status in ('pending', 'failed')
      and reservation_expires_at < p_now
    order by reservation_expires_at
    limit p_limit
    for update skip locked
  loop
    if app.release_order(expired.id, 'checkout expired') then
      update public.orders set status = 'cancelled', updated_at = now() where id = expired.id;
      insert into public.order_events (store_id, order_id, kind, from_status, to_status, message)
      values (expired.store_id, expired.id, 'reservation_expired', expired.status, 'cancelled',
              'Payment was not completed in time, so the items went back on sale.');
      released := released + 1;
    end if;
  end loop;
  return released;
end $$;

-- Manual stock change by store staff (restock, correction). The new available
-- count can never go below zero. Returns the new available count.
create or replace function app.adjust_stock(
  p_store uuid, p_variant uuid, p_delta integer, p_actor uuid, p_note text default ''
) returns integer
language plpgsql set search_path = ''
as $$
declare
  remaining integer;
begin
  if p_delta = 0 then
    raise exception 'zero_adjustment' using errcode = '22023';
  end if;
  update public.product_variants
     set stock_available = stock_available + p_delta
   where id = p_variant and store_id = p_store and stock_available + p_delta >= 0
  returning stock_available into remaining;
  if not found then
    raise exception 'invalid_adjustment' using errcode = 'P0001', detail = p_variant::text;
  end if;
  insert into public.inventory_movements (store_id, variant_id, kind, quantity, actor_user_id, note)
  values (p_store, p_variant, case when p_delta > 0 then 'restock' else 'adjustment' end, p_delta, p_actor, p_note);
  return remaining;
end $$;

revoke all on function
  app.reserve_order(uuid), app.settle_order_sale(uuid), app.release_order(uuid, text),
  app.restock_order(uuid, text), app.expire_reservations(timestamptz, int),
  app.adjust_stock(uuid, uuid, integer, uuid, text)
from public;
