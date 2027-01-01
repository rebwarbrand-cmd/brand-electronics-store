-- Brand Electronic — server-side manual broadcast.
-- Run once in the Supabase SQL editor. Safe to re-run.
--
-- Why: the dashboard used to POST straight to exp.host from the browser, and Expo's
-- push API sends no CORS headers — every manual broadcast died in the browser before
-- leaving the machine. The automatic order/restock notifications already send through
-- pg_net inside Postgres and they work, so manual broadcasts now ride the same rails.
--
-- Trade-off vs the old browser path: pg_net is fire-and-forget, so per-device Expo
-- receipts are not read and dead tokens are not pruned here. Expo simply drops dead
-- tokens silently; the hygiene cost is noise rows, not money.

begin;

create or replace function public.admin_broadcast_push(p_title text, p_body text, p_route text default '/')
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
  v_count integer := 0;
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;
  if p_title is null or length(trim(p_title)) = 0 or length(p_title) > 80 then
    raise exception 'invalid title';
  end if;
  if p_body is null or length(trim(p_body)) = 0 or length(p_body) > 178 then
    raise exception 'invalid body';
  end if;
  if p_route is null or length(p_route) = 0 or length(p_route) > 120 or left(p_route, 1) <> '/' then
    raise exception 'invalid route';
  end if;

  for t in select token from public.push_tokens loop
    perform public.send_push(
      t.token,
      trim(p_title),
      trim(p_body),
      jsonb_build_object('route', p_route)
    );
    v_count := v_count + 1;
  end loop;

  insert into public.push_broadcasts (title, body, route, sent, failed)
  values (trim(p_title), trim(p_body), p_route, v_count, 0);

  return v_count;
end;
$$;

revoke all on function public.admin_broadcast_push(text, text, text) from public, anon, authenticated;
grant execute on function public.admin_broadcast_push(text, text, text) to authenticated;

commit;
