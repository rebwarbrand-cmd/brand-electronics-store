-- Brand Electronic — ترقية منصة التجارة الكاملة.
-- Run once in the Supabase SQL editor AFTER schema.sql, admin.sql, order-security.sql,
-- order-hardening.sql, push.sql, reel-social.sql. Safe to re-run (idempotent).
--
-- What this builds:
--   1. orders belong to the buyer's automatic account (user_id) — nobody can read another's
--   2. full delivery status workflow with timeline history + delivery-company details
--   3. inventory: stock per product, decremented atomically inside the order transaction
--   4. stock/price alerts + abandoned-cart syncing + payment method capture
--   5. push automation: admins hear about new orders, buyers hear about every status change
-- Safe to re-run.

begin;

-- ─── 1. extensions for scheduled jobs and outbound HTTP (push sending) ─────────────
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- ─── 2. orders: ownership, richer statuses, delivery, payment, timeline ────────────
alter table public.orders add column if not exists user_id uuid references auth.users (id);
alter table public.orders add column if not exists status_history jsonb not null default '[]'::jsonb;
alter table public.orders add column if not exists delivery jsonb not null default '{}'::jsonb;
alter table public.orders add column if not exists payment jsonb not null default '{"method":"cod","status":"unpaid"}'::jsonb;
create index if not exists orders_user_id_idx on public.orders (user_id) where user_id is not null;

-- widen the status vocabulary. Existing rows keep working: new/confirmed/done/cancelled all remain valid.
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check check (
  status in ('new','confirmed','preparing','shipped','out_for_delivery','delivered','done','cancelled','returned')
);

-- the buyer reads ONLY their own orders — and only rows the server attributed to them.
drop policy if exists "buyer reads own orders" on public.orders;
create policy "buyer reads own orders" on public.orders for select
  using (user_id is not null and user_id = auth.uid());

-- ─── 3. inventory on products ──────────────────────────────────────────────────────
alter table public.products add column if not exists stock integer check (stock is null or stock >= 0);
-- null stock = not tracked (unlimited). zero = sold out.

-- ─── 4. product alerts: restock and price-drop subscriptions ───────────────────────
create table if not exists public.product_alerts (
  product_id text not null references public.products (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('restock','price')),
  created_at timestamptz not null default now(),
  primary key (product_id, user_id, kind)
);
alter table public.product_alerts enable row level security;
revoke all on public.product_alerts from public, anon, authenticated;
drop policy if exists "own alerts visible" on public.product_alerts;
create policy "own alerts visible" on public.product_alerts for select using (user_id = auth.uid());

-- ─── 5. cart sync for abandonment recovery ─────────────────────────────────────────
create table if not exists public.carts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  notified_at timestamptz
);
alter table public.carts enable row level security;
revoke all on public.carts from public, anon, authenticated;
drop policy if exists "own cart readable" on public.carts;
create policy "own cart readable" on public.carts for select using (user_id = auth.uid());

-- ─── 6. push tokens gain ownership + admin alert flag ──────────────────────────────
alter table public.push_tokens add column if not exists user_id uuid references auth.users (id);
alter table public.push_tokens add column if not exists order_alerts boolean not null default false;
create index if not exists push_tokens_user_idx on public.push_tokens (user_id) where user_id is not null;

-- registration now links the device to whoever is signed in on it (the automatic account).
create or replace function public.register_push_token(p_token text, p_platform text, p_lang text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_token is null or length(p_token) < 10 or length(p_token) > 200 then
    raise exception 'invalid token';
  end if;
  if p_platform not in ('ios','android','web') then
    raise exception 'invalid platform';
  end if;
  insert into public.push_tokens (token, platform, lang, user_id, last_seen)
  values (p_token, p_platform, left(coalesce(p_lang,''), 10), auth.uid(), now())
  on conflict (token) do update
    set last_seen = now(),
        platform = excluded.platform,
        lang = excluded.lang,
        user_id = coalesce(excluded.user_id, public.push_tokens.user_id);
end;
$$;
revoke all on function public.register_push_token(text, text, text) from public, anon, authenticated;
grant execute on function public.register_push_token(text, text, text) to anon, authenticated;

-- dashboard marks which devices receive new-order alerts (the owner's phone).
create or replace function public.admin_toggle_order_alerts(p_token text, p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.push_tokens set order_alerts = p_enabled where token = p_token;
end;
$$;
revoke all on function public.admin_toggle_order_alerts(text, boolean) from public, anon, authenticated;
grant execute on function public.admin_toggle_order_alerts(text, boolean) to authenticated;

-- ─── 7. place_order v3: ownership, stock, payment method — backward compatible ─────
create or replace function public.place_order(p_customer jsonb, p_items jsonb, p_amount integer, p_currency text, p_client_ref uuid, p_payment jsonb default null)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
  v_existing bigint;
  v_items jsonb := '[]'::jsonb;
  v_amount integer := 0;
  v_qty integer;
  v_pid text;
  v_product record;
  v_method text := coalesce(p_payment ->> 'method', 'cod');
  v_phone text := coalesce(p_customer ->> 'phone', '');
  v_name text := coalesce(p_customer ->> 'name', '');
  item jsonb;
begin
  if p_customer is null or jsonb_typeof(p_customer) <> 'object' then
    raise exception 'invalid customer';
  end if;
  if length(btrim(v_name)) < 2 or length(v_name) > 100 then
    raise exception 'invalid name';
  end if;
  if length(v_phone) < 7 or length(v_phone) > 20 or v_phone !~ '^[+0-9][0-9 ]*$' then
    raise exception 'invalid phone';
  end if;
  if length(coalesce(p_customer ->> 'city', '')) > 100 or length(coalesce(p_customer ->> 'address', '')) > 500
     or length(coalesce(p_customer ->> 'notes', '')) > 500 then
    raise exception 'invalid customer fields';
  end if;
  if v_method not in ('cod','fib') then
    raise exception 'invalid payment method';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'invalid items';
  end if;

  -- Idempotency: the same checkout session never creates two orders.
  if p_client_ref is not null then
    select id into v_existing from public.orders where client_ref = p_client_ref;
    if found then
      return v_existing;
    end if;
  end if;

  -- Rate limits, atomic under one advisory lock so bursts cannot slip through in parallel.
  -- The same lock serializes stock decrements — no overselling race is possible.
  perform pg_advisory_xact_lock(hashtext('place_order'));
  if (select count(*) from public.orders where created_at > now() - interval '1 hour' and customer ->> 'phone' = v_phone) >= 3 then
    raise warning 'place_order flood: phone % exceeded 3 orders/hour', v_phone;
    raise exception 'slow_down';
  end if;
  if (select count(*) from public.orders where created_at > now() - interval '1 hour') >= 120 then
    raise warning 'place_order flood: shop exceeded 120 orders/hour';
    raise exception 'slow_down';
  end if;

  -- Prices, names and availability come from the catalogue, never the client.
  for item in select * from jsonb_array_elements(p_items) loop
    v_pid := coalesce(item ->> 'id', '');
    v_qty := coalesce((item ->> 'qty')::integer, 0);
    if v_qty < 1 or v_qty > 20 or length(v_pid) = 0 or length(v_pid) > 200 then
      raise exception 'invalid item';
    end if;
    select id, name, price, stock into v_product from public.products where id = v_pid for update;
    if not found then
      raise exception 'unknown product';
    end if;
    if v_product.stock is not null then
      if v_product.stock < v_qty then
        raise exception 'out_of_stock';
      end if;
      update public.products set stock = stock - v_qty where id = v_pid;
    end if;
    v_items := v_items || jsonb_build_object(
      'id', v_product.id,
      'name', v_product.name,
      'qty', v_qty,
      'unitPrice', v_product.price
    );
    v_amount := v_amount + v_product.price * v_qty;
  end loop;

  insert into public.orders (customer, items, amount, currency, client_ref, user_id, status_history, payment)
  values (
    p_customer,
    v_items,
    v_amount,
    p_currency,
    p_client_ref,
    auth.uid(),
    jsonb_build_array(jsonb_build_object('status','new','at', now(),'note','')),
    jsonb_build_object('method', v_method, 'status', case when v_method = 'cod' then 'unpaid' else 'pending' end)
  )
  returning id into v_id;

  -- an ordered cart is no longer abandoned.
  delete from public.carts where user_id = auth.uid();
  return v_id;
end;
$$;
revoke all on function public.place_order(jsonb, jsonb, integer, text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.place_order(jsonb, jsonb, integer, text, uuid, jsonb) to anon, authenticated;

-- ─── 8. buyer-facing order list ────────────────────────────────────────────────────
create or replace function public.my_orders()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', o.id,
    'items', o.items,
    'amount', o.amount,
    'currency', o.currency,
    'status', o.status,
    'history', o.status_history,
    'delivery', o.delivery,
    'payment', o.payment,
    'created', o.created_at
  ) order by o.created_at desc), '[]'::jsonb)
  from public.orders o
  where o.user_id = auth.uid();
$$;
revoke all on function public.my_orders() from public, anon, authenticated;
grant execute on function public.my_orders() to authenticated;

-- ─── 9. admin order workflow: status transitions + delivery details ────────────────
create or replace function public.admin_update_order(p_order bigint, p_status text default null, p_note text default null, p_delivery jsonb default null, p_payment_status text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_status is not null and p_status not in ('new','confirmed','preparing','shipped','out_for_delivery','delivered','done','cancelled','returned') then
    raise exception 'invalid status';
  end if;
  if p_note is not null and length(p_note) > 300 then raise exception 'invalid note'; end if;
  update public.orders set
    status = coalesce(p_status, status),
    status_history = case
      when p_status is not null and p_status <> status
      then status_history || jsonb_build_object('status', p_status, 'at', now(), 'note', coalesce(p_note,''))
      else status_history
    end,
    delivery = coalesce(p_delivery, delivery),
    payment = case
      when p_payment_status in ('unpaid','pending','paid','failed')
      then payment || jsonb_build_object('status', p_payment_status)
      else payment
    end
  where id = p_order;
  if not found then raise exception 'unknown order'; end if;
end;
$$;
revoke all on function public.admin_update_order(bigint, text, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.admin_update_order(bigint, text, text, jsonb, text) to authenticated;

-- ─── 10. product alert subscriptions ───────────────────────────────────────────────
create or replace function public.subscribe_product_alert(p_product text, p_kind text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if p_kind not in ('restock','price') then raise exception 'invalid kind'; end if;
  if not exists (select 1 from public.products where id = p_product) then raise exception 'unknown product'; end if;
  insert into public.product_alerts (product_id, user_id, kind) values (p_product, auth.uid(), p_kind)
  on conflict do nothing;
end;
$$;

create or replace function public.unsubscribe_product_alert(p_product text, p_kind text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  delete from public.product_alerts where product_id = p_product and user_id = auth.uid() and kind = p_kind;
end;
$$;
revoke all on function public.subscribe_product_alert(text, text), public.unsubscribe_product_alert(text, text) from public, anon, authenticated;
grant execute on function public.subscribe_product_alert(text, text), public.unsubscribe_product_alert(text, text) to authenticated;

-- ─── 11. cart syncing (the app mirrors the cart here; abandonment job uses it) ─────
create or replace function public.sync_cart(p_items jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then return; end if;  -- signed-out browsing simply is not tracked
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 50 then
    raise exception 'invalid items';
  end if;
  if jsonb_array_length(p_items) = 0 then
    delete from public.carts where user_id = auth.uid();
    return;
  end if;
  insert into public.carts (user_id, items, updated_at)
  values (auth.uid(), p_items, now())
  on conflict (user_id) do update set items = excluded.items, updated_at = now();
end;
$$;
revoke all on function public.sync_cart(jsonb) from public, anon, authenticated;
grant execute on function public.sync_cart(jsonb) to authenticated;

-- ─── 12. push sending primitives (Expo Push API over pg_net) ───────────────────────
create or replace function public.send_push(p_token text, p_title text, p_body text, p_data jsonb default '{}'::jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform net.http_post(
    url := 'https://exp.host/--/api/v2/push/send',
    body := jsonb_build_object('to', p_token, 'title', p_title, 'body', p_body, 'sound', 'default', 'data', p_data),
    headers := '{"Content-Type":"application/json"}'::jsonb
  );
end;
$$;
revoke all on function public.send_push(text, text, text, jsonb) from public, anon, authenticated;

-- new order → every owner device with order_alerts enabled
create or replace function public.notify_admins_new_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
begin
  for t in select token from public.push_tokens where order_alerts loop
    perform public.send_push(
      t.token,
      'طلب جديد #' || NEW.id,
      coalesce(NEW.customer ->> 'name','زبون') || ' — ' || NEW.amount || ' ' || NEW.currency,
      jsonb_build_object('kind','new_order','order', NEW.id)
    );
  end loop;
  return NEW;
end;
$$;
drop trigger if exists orders_notify_admins on public.orders;
create trigger orders_notify_admins after insert on public.orders
  for each row execute function public.notify_admins_new_order();

-- status change → the buyer's own devices
create or replace function public.notify_buyer_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
  v_text text;
begin
  if NEW.status = OLD.status or NEW.user_id is null then
    return NEW;
  end if;
  v_text := case NEW.status
    when 'confirmed' then 'تم تأكيد طلبك وجارٍ تجهيزه'
    when 'preparing' then 'طلبك قيد التجهيز الآن'
    when 'shipped' then 'طلبك أصبح مع شركة التوصيل'
    when 'out_for_delivery' then 'طلبك في الطريق إليك'
    when 'delivered' then 'تم تسليم طلبك — شكراً لتسوقك معنا'
    when 'done' then 'اكتمل طلبك — شكراً لتسوقك معنا'
    when 'cancelled' then 'تم إلغاء طلبك — تواصل معنا للتفاصيل'
    when 'returned' then 'تم إرجاع طلبك — تواصل معنا للتفاصيل'
    else 'تحديث جديد على طلبك'
  end;
  for t in select token from public.push_tokens where user_id = NEW.user_id loop
    perform public.send_push(t.token, 'طلبك #' || NEW.id, v_text, jsonb_build_object('kind','order_status','order', NEW.id));
  end loop;
  return NEW;
end;
$$;
drop trigger if exists orders_notify_buyer on public.orders;
create trigger orders_notify_buyer after update of status on public.orders
  for each row execute function public.notify_buyer_status();

-- restock / price drop → subscribed users, alerts fire once then clear
create or replace function public.notify_product_watchers()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  a record;
  t record;
begin
  -- restock: was empty/tracked, now positive
  if coalesce(OLD.stock, 0) = 0 and coalesce(NEW.stock, 0) > 0 then
    for a in select user_id from public.product_alerts where product_id = NEW.id and kind = 'restock' loop
      for t in select token from public.push_tokens where user_id = a.user_id loop
        perform public.send_push(t.token, 'توفر مجدداً', NEW.name || ' — اطلبه الآن قبل نفاده', jsonb_build_object('kind','restock','product', NEW.id));
      end loop;
    end loop;
    delete from public.product_alerts where product_id = NEW.id and kind = 'restock';
  end if;
  -- price drop
  if NEW.price < OLD.price then
    for a in select user_id from public.product_alerts where product_id = NEW.id and kind = 'price' loop
      for t in select token from public.push_tokens where user_id = a.user_id loop
        perform public.send_push(t.token, 'نزل السعر', NEW.name || ' — الآن بـ ' || NEW.price || ' د.ع', jsonb_build_object('kind','price_drop','product', NEW.id));
      end loop;
    end loop;
    delete from public.product_alerts where product_id = NEW.id and kind = 'price';
  end if;
  return NEW;
end;
$$;
drop trigger if exists products_notify_watchers on public.products;
create trigger products_notify_watchers after update of stock, price on public.products
  for each row execute function public.notify_product_watchers();

-- ─── 13. abandoned carts: hourly sweep, one reminder per cart version ──────────────
create or replace function public.remind_abandoned_carts()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c record;
  t record;
begin
  for c in
    select user_id, items from public.carts
    where updated_at < now() - interval '3 hours'
      and updated_at > now() - interval '48 hours'
      and (notified_at is null or notified_at < updated_at)
      and not exists (
        select 1 from public.orders o
        where o.user_id = carts.user_id and o.created_at > carts.updated_at
      )
    limit 200
  loop
    for t in select token from public.push_tokens where user_id = c.user_id loop
      perform public.send_push(t.token, 'سلتك تنتظرك', 'تركت منتجات في سلتك — أكمل طلبك قبل نفاد الكمية', jsonb_build_object('kind','cart_reminder'));
    end loop;
    update public.carts set notified_at = now() where user_id = c.user_id;
  end loop;
end;
$$;
revoke all on function public.remind_abandoned_carts() from public, anon, authenticated;

-- schedule hourly (idempotent: unschedule any previous copy first)
do $$
begin
  if exists (select 1 from cron.job where jobname = 'abandoned-carts') then
    perform cron.unschedule('abandoned-carts');
  end if;
exception when others then null;
end $$;
select cron.schedule('abandoned-carts', '15 * * * *', 'select public.remind_abandoned_carts()');

-- ─── 14. analytics for the dashboard ───────────────────────────────────────────────
create or replace function public.admin_analytics()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'totals', (select jsonb_build_object(
      'orders', count(*),
      'revenue', coalesce(sum(amount) filter (where status not in ('cancelled','returned')), 0),
      'today', count(*) filter (where created_at > current_date),
      'week', count(*) filter (where created_at > now() - interval '7 days')
    ) from public.orders),
    'byStatus', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) n from public.orders group by status) s), '{}'::jsonb),
    'daily', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'orders', n, 'revenue', rev) order by d) from (
      select created_at::date d, count(*) n, coalesce(sum(amount) filter (where status not in ('cancelled','returned')),0) rev
      from public.orders where created_at > now() - interval '30 days' group by 1
    ) x), '[]'::jsonb),
    'topProducts', coalesce((select jsonb_agg(jsonb_build_object('name', nm, 'qty', q, 'revenue', rev) order by q desc) from (
      select item ->> 'name' nm, sum((item ->> 'qty')::int) q, sum((item ->> 'qty')::int * (item ->> 'unitPrice')::int) rev
      from public.orders, lateral jsonb_array_elements(items) item
      where status not in ('cancelled','returned') and created_at > now() - interval '30 days'
      group by 1 order by 2 desc limit 8
    ) y), '[]'::jsonb),
    'lowStock', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'stock', stock) order by stock) from (
      select id, name, stock from public.products where stock is not null and stock <= 5 limit 10
    ) z), '[]'::jsonb)
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.admin_analytics() from public, anon, authenticated;
grant execute on function public.admin_analytics() to authenticated;

commit;
