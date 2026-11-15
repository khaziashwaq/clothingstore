-- A coupon use is claimed when an order is placed, so usage limits hold even when
-- many shoppers check out at once. Releasing an order's stock (failed, abandoned
-- or cancelled before payment) now also gives its coupon use back, in the same
-- step, so the two can never drift apart.

create or replace function app.release_order(p_order uuid, p_note text default '') returns boolean
language plpgsql set search_path = ''
as $$
declare
  item record;
  coupon uuid;
begin
  update public.orders set inventory_state = 'released', updated_at = now()
   where id = p_order and inventory_state = 'reserved'
  returning coupon_id into coupon;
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
  if coupon is not null then
    update public.coupons set used_count = greatest(used_count - 1, 0) where id = coupon;
  end if;
  return true;
end $$;

-- Claims one use of a coupon, or returns false if it is used up. Atomic: two
-- shoppers taking the last use cannot both succeed.
create or replace function app.claim_coupon(p_coupon uuid) returns boolean
language plpgsql set search_path = ''
as $$
begin
  update public.coupons set used_count = used_count + 1
   where id = p_coupon and active
     and (usage_limit is null or used_count < usage_limit);
  return found;
end $$;

revoke all on function app.release_order(uuid, text), app.claim_coupon(uuid) from public;
