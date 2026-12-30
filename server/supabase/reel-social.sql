-- Run once in the Supabase SQL editor. Imported Instagram IDs need not exist in public.reels.
begin;

create table if not exists public.reel_likes (
  reel_id text not null check (length(reel_id) between 1 and 200),
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (reel_id, user_id)
);
create table if not exists public.reel_comments (
  id bigint generated always as identity primary key,
  reel_id text not null check (length(reel_id) between 1 and 200),
  user_id uuid not null references auth.users(id) on delete cascade,
  parent_id bigint,
  body text not null check (length(body) between 1 and 500 and body ~ '[^[:space:]]'),
  created_at timestamptz not null default now(),
  unique (reel_id, id),
  foreign key (reel_id, parent_id) references public.reel_comments(reel_id, id) on delete cascade
);
create index if not exists reel_thread on public.reel_comments(reel_id, parent_id, id);
create index if not exists reel_author_time on public.reel_comments(user_id, created_at desc);
alter table public.reel_likes enable row level security;
alter table public.reel_comments enable row level security;
revoke all on public.reel_likes, public.reel_comments from public, anon, authenticated;

-- Only aggregate counts, pseudonyms and the caller's own flags leave the database.
create or replace function public.reel_social(p_reel text, p_limit int default 0)
returns jsonb language sql stable security definer set search_path = '' as $$
  with roots as (
    select id from public.reel_comments
    where reel_id = p_reel and parent_id is null
    order by id desc limit greatest(0, least(p_limit, 200))
  )
  select jsonb_build_object(
    'likes', (select count(*) from public.reel_likes where reel_id = p_reel),
    'liked', exists(select 1 from public.reel_likes where reel_id = p_reel and user_id = auth.uid()),
    'comments', (select count(*) from public.reel_comments where reel_id = p_reel),
    'threads', (select count(*) from public.reel_comments where reel_id = p_reel and parent_id is null),
    'items', case when p_limit > 0 then coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'parent', c.parent_id, 'body', c.body, 'created', c.created_at,
        'author', left(md5(c.user_id::text || p_reel), 6), 'mine', c.user_id = auth.uid()
      ) order by roots.id desc, c.id)
      from roots join public.reel_comments c on c.reel_id = p_reel and coalesce(c.parent_id,c.id) = roots.id
    ), '[]'::jsonb) else '[]'::jsonb end
  );
$$;

create or replace function public.reel_like(p_reel text, p_liked boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if p_liked then
    insert into public.reel_likes(reel_id,user_id) values (p_reel,auth.uid()) on conflict do nothing;
  else
    delete from public.reel_likes where reel_id = p_reel and user_id = auth.uid();
  end if;
  return public.reel_social(p_reel,0);
end;
$$;

create or replace function public.reel_comment(p_reel text, p_body text, p_parent bigint default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if exists(select 1 from public.reel_comments where user_id = auth.uid() and created_at > now() - interval '2 seconds')
    then raise exception 'slow_down'; end if;
  if p_parent is not null and not exists (
    select 1 from public.reel_comments where reel_id = p_reel and id = p_parent and parent_id is null
  ) then raise exception 'Invalid reply'; end if;
  insert into public.reel_comments(reel_id,user_id,parent_id,body) values (p_reel,auth.uid(),p_parent,btrim(p_body));
end;
$$;

revoke all on function public.reel_social(text,int), public.reel_like(text,boolean), public.reel_comment(text,text,bigint) from public, anon, authenticated;
grant execute on function public.reel_social(text,int) to anon, authenticated;
grant execute on function public.reel_like(text,boolean), public.reel_comment(text,text,bigint) to authenticated;
commit;
