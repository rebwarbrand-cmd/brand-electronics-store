-- Brand Electronic — تشديد استقبال الطلبات.
-- Run once in the Supabase SQL editor AFTER schema.sql and admin.sql.
--
-- Why: the original "anyone places an order" insert policy accepted any jsonb payload,
-- unlimited times, so anyone holding the public anon key could flood the store with fake
-- orders or retry-duplicated ones. This file replaces the open insert with a validated,
-- rate-limited, idempotent RPC while keeping checkout working for anonymous shoppers.
--
-- Safe to re-run.

begin;

-- Idempotency key the app generates once per checkout session; network retries and
-- double-taps collapse into one row instead of twins.
alter table public.orders add column if not exists client_ref uuid;
create unique index if not exists orders_client_ref_key on public.orders (client_ref) where client_ref is not null;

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
  if p_amount is null or p_amount < 0 or p_amount > 500000000 then
    raise exception 'invalid amount';
  end if;
  if p_currency <> 'IQD' then
    raise exception 'invalid currency';
  end if;
  -- Every item carries what the delivery note prints; nothing more is ever read back.
  if exists (
    select 1 from jsonb_array_elements(p_items) item
    where length(coalesce(item ->> 'name', '')) < 2
       or length(coalesce(item ->> 'name', '')) > 200
       or coalesce((item ->> 'qty')::int, 0) < 1
       or coalesce((item ->> 'qty')::int, 0) > 20
       or coalesce((item ->> 'unitPrice')::int, -1) < 0
  ) then
    raise exception 'invalid items';
  end if;

  -- Idempotency: the same checkout session retried returns the order it already placed.
  if p_client_ref is not null then
    select id into v_existing from public.orders where client_ref = p_client_ref;
    if found then
      return v_existing;
    end if;
  end if;

  -- Rate limits, atomic under one advisory lock so bursts cannot slip through in parallel.
  -- A phone number orders at most 3 times an hour; the whole shop at most 120 an hour,
  -- far above real traffic but a hard ceiling for floods.
  perform pg_advisory_xact_lock(hashtext('place_order'));
  if (select count(*) from public.orders where created_at > now() - interval '1 hour' and customer ->> 'phone' = v_phone) >= 3 then
    raise exception 'slow_down';
  end if;
  if (select count(*) from public.orders where created_at > now() - interval '1 hour') >= 120 then
    raise exception 'slow_down';
  end if;

  insert into public.orders (customer, items, amount, currency, client_ref)
  values (p_customer, p_items, p_amount, p_currency, p_client_ref)
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.place_order(jsonb, jsonb, integer, text, uuid) from public, anon, authenticated;
grant execute on function public.place_order(jsonb, jsonb, integer, text, uuid) to anon, authenticated;

commit;

-- After every installed app that matters runs the RPC build (TestFlight 6+, current web),
-- close the direct path completely so ONLY the validated RPC can create orders:
--
--   drop policy if exists "anyone places an order" on public.orders;
--
-- The web build updates instantly, so run that line as soon as the new app build is out.
