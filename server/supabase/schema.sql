-- Brand Electronic — Supabase schema.
-- Run this once in the Supabase SQL editor, then run seed.sql.
--
-- Shape: a public catalogue (products, categories, banners, reels, ads) that anyone can read,
-- an orders table that anyone can write to but only the owner can read (through the PIN-gated
-- RPCs at the bottom — the app's admin page uses those, never a direct select).

create table if not exists public.categories (
  id text primary key,
  name text not null,
  image_url text,
  sort int not null default 0
);

create table if not exists public.products (
  id text primary key,
  name text not null,
  brand text not null,
  category text not null references public.categories (id),
  price integer not null check (price >= 0),
  old_price integer check (old_price is null or old_price > price),
  image_url text,
  summary text not null default '',
  specs jsonb not null default '[]'::jsonb,
  sort int not null default 0
);

create table if not exists public.banners (
  id text primary key,
  title text not null,
  detail text not null default '',
  cta text not null default '',
  image_url text,
  href text not null default '/',
  sort int not null default 0
);

create table if not exists public.reels (
  id text primary key,
  title text not null,
  url text not null default '',
  video_url text,
  cover_url text,
  category text not null default '',
  sort int not null default 0
);

create table if not exists public.ads (
  id text primary key,
  kind text not null check (kind in ('flash', 'spot', 'brand', 'ticker', 'visit')),
  product_id text references public.products (id),
  brand text,
  line text,
  image_url text,
  words jsonb,
  sort int not null default 0
);

create table if not exists public.orders (
  id bigint generated always as identity primary key,
  customer jsonb not null,
  items jsonb not null,
  amount integer not null check (amount >= 0),
  currency text not null default 'IQD',
  status text not null default 'new' check (status in ('new', 'confirmed', 'done', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value text not null
);

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.banners enable row level security;
alter table public.reels enable row level security;
alter table public.ads enable row level security;
alter table public.orders enable row level security;
alter table public.app_settings enable row level security;

-- The catalogue is public information: anyone may read it.
create policy "public read" on public.categories for select using (true);
create policy "public read" on public.products for select using (true);
create policy "public read" on public.banners for select using (true);
create policy "public read" on public.reels for select using (true);
create policy "public read" on public.ads for select using (true);

-- Anyone may place an order; nobody may read, change or delete one through the table —
-- order management is admin-only via admin.sql's policies.
create policy "anyone places an order" on public.orders for insert with check (true);

-- app_settings gets no policies: only the dashboard's is_admin() checks reach it
-- through security-definer rights.
