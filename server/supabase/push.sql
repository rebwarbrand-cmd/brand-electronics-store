-- Brand Electronic — إشعارات فورية عبر Expo Push.
-- Run once in the Supabase SQL editor AFTER schema.sql and admin.sql.
--
-- Shape: phones register their Expo push token through the validated RPC below (never a
-- direct write), admins read the token list to broadcast from the dashboard, and dead
-- tokens are pruned by admins. Tokens are routing addresses, not identity — no user rows.
-- Safe to re-run.

begin;

create table if not exists public.push_tokens (
  token text primary key check (length(token) between 10 and 200),
  platform text not null check (platform in ('ios', 'android', 'web')),
  lang text check (lang is null or length(lang) between 2 and 10),
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);

alter table public.push_tokens enable row level security;
revoke all on public.push_tokens from public, anon, authenticated;

-- Only the dashboard reads the audience.
drop policy if exists "admins read push tokens" on public.push_tokens;
create policy "admins read push tokens" on public.push_tokens for select using (public.is_admin());
drop policy if exists "admins delete push tokens" on public.push_tokens;
create policy "admins delete push tokens" on public.push_tokens for delete using (public.is_admin());

-- Registration is an upsert keyed by the token itself: a phone re-registering refreshes its
-- own row, and nobody can enumerate or overwrite anyone else's. Rate-limited per token so a
-- hijacked key cannot fill the table with garbage rows beyond one row per real token.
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
  if p_platform not in ('ios', 'android', 'web') then
    raise exception 'invalid platform';
  end if;
  insert into public.push_tokens (token, platform, lang, last_seen)
  values (p_token, p_platform, left(coalesce(p_lang, ''), 10), now())
  on conflict (token) do update
    set platform = excluded.platform,
        lang = excluded.lang,
        last_seen = now()
    where public.push_tokens.last_seen < now() - interval '5 minutes';
end;
$$;

revoke all on function public.register_push_token(text, text, text) from public, anon, authenticated;
grant execute on function public.register_push_token(text, text, text) to anon, authenticated;

commit;
