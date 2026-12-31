-- Brand Electronic — التحقق السيرفري من الأسعار وإغلاق مسار الإدراج المباشر.
-- Run once in the Supabase SQL editor AFTER order-security.sql.
--
-- Why: v1 validated shapes but still trusted the client-sent prices and total. Anyone with
-- the public anon key could order a 1,000,000 IQD product with amount 0, and the delivery
-- note would print the fake numbers. This version recomputes every line from the products
-- table — the database price and name win, the client-sent numbers are never trusted —
-- and it closes the legacy direct-insert path now that every client talks to the RPC.
--
-- Safe to re-run.

begin;

create or replace function public.place_order(p_customer jsonb, p_items jsonb, p_amount integer, p_currency text, p_client_ref uuid)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing bigint;
  v_id bigint;
  v_phone text := coalesce(p_customer ->> 'phone', '');
  v_name text := coalesce(p_customer ->> 'name', '');
  v_amount integer;
  v_items jsonb;
  v_bad int;
begin
  -- Shape validation: the store only ever needs a name, a phone, a city, an address and items.
  if p_customer is null or jsonb_typeof(p_customer) <> 'object' then
    raise exception 'invalid order';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'invalid order';
  end if;
  if length(btrim(v_name)) < 2 or length(v_name) > 100 then
    raise exception 'invalid name';
  end if;
  if length(v_phone) < 7 or length(v_phone) > 20 or v_phone !~ '^[+0-9][0-9 ]*$' then
    raise exception 'invalid phone';
  end if;
  if length(coalesce(p_customer ->> 'city', '')) > 100 or length(coalesce(p_customer ->> 'address', '')) > 500
     or length(coalesce(p_customer ->> 'notes', '')) > 500 then
    raise exception 'invalid address';
  end if;
  if p_currency <> 'IQD' then
    raise exception 'invalid currency';
  end if;
  -- Quantities are bounded; everything else about a line is re-read from the catalogue below.
  if exists (
    select 1 from jsonb_array_elements(p_items) item
    where coalesce((item ->> 'qty')::int, 0) < 1
       or coalesce((item ->> 'qty')::int, 0) > 20
       or length(coalesce(item ->> 'id', '')) > 200
  ) then
    raise exception 'invalid items';
  end if;

  -- Rebuild the lines from the products table: authoritative id, name and unit price.
  -- A line naming a product the store no longer carries fails the whole order rather than
  -- shipping a note the warehouse cannot fulfil.
  select count(*) into v_bad
  from jsonb_array_elements(p_items) item
  left join public.products p on p.id = item ->> 'id'
  where p.id is null;
  if v_bad > 0 then
    raise exception 'invalid items';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', p.id, 'name', p.name, 'qty', least((item ->> 'qty')::int, 20), 'unitPrice', p.price
         )), '[]'::jsonb),
         coalesce(sum(p.price * least((item ->> 'qty')::int, 20)), 0)
    into v_items, v_amount
  from jsonb_array_elements(p_items) item
  join public.products p on p.id = item ->> 'id';

  -- Idempotency: the same checkout session retried returns the order it already placed.
  if p_client_ref is not null then
    select id into v_existing from public.orders where client_ref = p_client_ref;
    if found then
      return v_existing;
    end if;
  end if;

  -- Rate limits, atomic under one advisory lock so bursts cannot slip through in parallel.
  -- A phone number orders at most 3 times an hour; the whole shop at most 120 an hour.
  -- Violations are warnings in the Postgres log (Supabase dashboard → Logs) before the
  -- exception rolls the attempt back.
  perform pg_advisory_xact_lock(hashtext('place_order'));
  if (select count(*) from public.orders where created_at > now() - interval '1 hour' and customer ->> 'phone' = v_phone) >= 3 then
    raise warning 'place_order flood: phone % exceeded 3 orders/hour', v_phone;
    raise exception 'slow_down';
  end if;
  if (select count(*) from public.orders where created_at > now() - interval '1 hour') >= 120 then
    raise warning 'place_order flood: shop exceeded 120 orders/hour';
    raise exception 'slow_down';
  end if;

  insert into public.orders (customer, items, amount, currency, client_ref)
  values (p_customer, v_items, v_amount, p_currency, p_client_ref)
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.place_order(jsonb, jsonb, integer, text, uuid) from public, anon, authenticated;
grant execute on function public.place_order(jsonb, jsonb, integer, text, uuid) to anon, authenticated;

-- Every client that matters now talks to the RPC (web is live with it, iOS build 6+);
-- the open insert it replaced closes here. Admins keep full access through their policies.
drop policy if exists "anyone places an order" on public.orders;

commit;
