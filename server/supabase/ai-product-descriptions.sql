-- AI product descriptions cache — one row per product+language.
-- The edge function regenerates a row only when the product content hash changes,
-- so repeat page opens are instant and cost no model calls.
-- No Arabic literals — safe to paste through any clipboard chain.

create table if not exists public.product_ai_descriptions (
  product text not null references public.products (id) on delete cascade,
  lang text not null,
  text text not null,
  source_hash text not null,
  created_at timestamptz not null default now(),
  primary key (product, lang)
);

alter table public.product_ai_descriptions enable row level security;

-- Only the service role (the ai-chat edge function) reads and writes this table;
-- RLS with zero policies denies every client even if grants existed.
revoke all on public.product_ai_descriptions from anon, authenticated;
grant select, insert, update, delete on public.product_ai_descriptions to service_role;
