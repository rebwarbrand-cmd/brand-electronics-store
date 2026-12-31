-- Brand Electronic — إصلاح المنح الجدولية + ترقية رؤية الأدمن.
-- Run once in the Supabase SQL editor AFTER commerce-upgrade.sql. Safe to re-run.
--
-- Why: table-level GRANTs are checked BEFORE RLS policies. push_tokens was created with
-- `revoke all` and never re-granted, so even admins hit "permission denied for table".
-- The RLS policies below still decide WHO sees which rows — the grants only open the door.

begin;

-- ─── 1. table-level grants (RLS still filters every row) ─────────────────────────
grant select, delete on public.push_tokens to authenticated;
grant select on public.product_alerts to authenticated;
grant select on public.carts to authenticated;

-- ─── 2. admins see abandoned carts and alert demand (owners keep their own access) ─
drop policy if exists "admins read carts" on public.carts;
create policy "admins read carts" on public.carts for select using (public.is_admin());

drop policy if exists "admins read alerts" on public.product_alerts;
create policy "admins read alerts" on public.product_alerts for select using (public.is_admin());

-- ─── 3. saved delivery companies — one tap in the order card instead of retyping ──
create table if not exists public.delivery_companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 100),
  phone text not null check (length(phone) between 7 and 20),
  note text not null default '' check (length(note) <= 200),
  created_at timestamptz not null default now()
);
alter table public.delivery_companies enable row level security;
revoke all on public.delivery_companies from public, anon;
grant select, insert, update, delete on public.delivery_companies to authenticated;

drop policy if exists "admins manage delivery companies" on public.delivery_companies;
create policy "admins manage delivery companies" on public.delivery_companies for all
  using (public.is_admin()) with check (public.is_admin());

-- ─── 4. reel comments moderation: admins can read and delete any comment ─────────
-- (the app already shows comments; the store owner must be able to remove abuse)
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'reel_comments') then
    execute 'grant select, delete on public.reel_comments to authenticated';
    if not exists (
      select 1 from pg_policies where schemaname = 'public' and tablename = 'reel_comments' and policyname = 'admins moderate comments'
    ) then
      execute 'create policy "admins moderate comments" on public.reel_comments for delete using (public.is_admin())';
    end if;
    if not exists (
      select 1 from pg_policies where schemaname = 'public' and tablename = 'reel_comments' and policyname = 'admins read comments'
    ) then
      execute 'create policy "admins read comments" on public.reel_comments for select using (public.is_admin())';
    end if;
  end if;
end $$;

-- ─── 5. push broadcast log — the dashboard shows what was sent and how it landed ──
create table if not exists public.push_broadcasts (
  id bigint generated always as identity primary key,
  title text not null,
  body text not null,
  route text not null default '/',
  sent integer not null default 0,
  failed integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.push_broadcasts enable row level security;
revoke all on public.push_broadcasts from public, anon;
grant select, insert on public.push_broadcasts to authenticated;

drop policy if exists "admins manage broadcasts" on public.push_broadcasts;
create policy "admins manage broadcasts" on public.push_broadcasts for all
  using (public.is_admin()) with check (public.is_admin());

-- ─── 6. abandoned-cart and demand views for the dashboard ────────────────────────
create or replace function public.admin_abandoned_carts()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
    'user', c.user_id, 'items', c.items, 'updated', c.updated_at, 'notified', c.notified_at
  ) order by c.updated_at desc) from public.carts c), '[]'::jsonb);
end;
$$;
revoke all on function public.admin_abandoned_carts() from public, anon, authenticated;
grant execute on function public.admin_abandoned_carts() to authenticated;

create or replace function public.admin_product_demand()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('product', product_id, 'kind', kind, 'count', n) order by n desc)
    from (select product_id, kind, count(*) n from public.product_alerts group by 1, 2) x), '[]'::jsonb);
end;
$$;
revoke all on function public.admin_product_demand() from public, anon, authenticated;
grant execute on function public.admin_product_demand() to authenticated;

commit;
