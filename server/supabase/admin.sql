-- Brand Electronic — لوحة الإدارة (مرحلة الإدمن).
-- Run this once in the Supabase SQL editor AFTER schema.sql. It adds a real admin account
-- (Supabase Auth), write policies restricted to admins, and Storage rules for image uploads.
-- The in-app PIN page is gone, so the old PIN RPCs are dropped here.
-- Safe to re-run: every policy is dropped before it is created.

-- Who counts as an admin: rows in this table, by auth.users id.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);

-- The first admin (created through the Auth admin API). Add more rows for other users.
insert into public.admin_users (user_id) values ('f8249257-7b58-4a01-a41b-1b0ac985a63f')
on conflict (user_id) do nothing;

alter table public.admin_users enable row level security;

-- Everyone reads only their own admin row — enough for the "am I an admin" check,
-- and it cannot recurse into itself like an exists-subquery policy would.
drop policy if exists "admins read admins" on public.admin_users;
create policy "admins read admins" on public.admin_users for select
  using (user_id = auth.uid());

-- One check reused by every write policy below: an admin is whoever carries the
-- role='admin' app_metadata claim (set through the Auth admin API) OR sits in admin_users.
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
      or exists (select 1 from public.admin_users where user_id = auth.uid())
$$;

-- Catalogue tables: public read stays; writes become admin-only.
drop policy if exists "admins write" on public.categories;
create policy "admins write" on public.categories for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins write" on public.products;
create policy "admins write" on public.products   for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins write" on public.banners;
create policy "admins write" on public.banners    for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins write" on public.reels;
create policy "admins write" on public.reels      for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins write" on public.ads;
create policy "admins write" on public.ads        for all using (public.is_admin()) with check (public.is_admin());

-- Orders: the public may still place one; admins may read, update and delete.
drop policy if exists "admins read orders" on public.orders;
create policy "admins read orders"   on public.orders for select using (public.is_admin());
drop policy if exists "admins update orders" on public.orders;
create policy "admins update orders" on public.orders for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins delete orders" on public.orders;
create policy "admins delete orders" on public.orders for delete using (public.is_admin());

-- Settings: admins read/write; nobody else touches it.
drop policy if exists "admins read settings" on public.app_settings;
create policy "admins read settings"  on public.app_settings for select using (public.is_admin());
drop policy if exists "admins write settings" on public.app_settings;
create policy "admins write settings" on public.app_settings for all    using (public.is_admin()) with check (public.is_admin());

-- Storage: the `media` bucket is public-read; only admins upload/change/delete objects.
drop policy if exists "admins upload media" on storage.objects;
create policy "admins upload media" on storage.objects for insert
  with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "admins update media" on storage.objects;
create policy "admins update media" on storage.objects for update
  using (bucket_id = 'media' and public.is_admin()) with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "admins delete media" on storage.objects;
create policy "admins delete media" on storage.objects for delete
  using (bucket_id = 'media' and public.is_admin());
drop policy if exists "public read media" on storage.objects;
create policy "public read media" on storage.objects for select
  using (bucket_id = 'media');

-- The in-app PIN gate is removed; the dashboard uses Auth + the policies above.
drop function if exists public.get_orders (text);
drop function if exists public.set_order_status (text, bigint, text);
