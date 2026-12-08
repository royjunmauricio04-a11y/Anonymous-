-- Anonymous: public post comments (text-only)
-- Run once in Supabase > SQL Editor after setup.sql and safety-upgrade.sql.
-- Comments are tied to one public root post and never expose the commenter account.

create table if not exists public.public_post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.messages(id) on delete cascade,
  author_auth_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists public_post_comments_post_created
  on public.public_post_comments (post_id, created_at, id);

alter table public.public_post_comments enable row level security;
revoke all on public.public_post_comments from public, anon, authenticated;

create or replace function public.get_public_post_comments(p_message_id uuid)
returns table (id uuid, body text, created_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if not exists (
    select 1 from public.messages m
     where m.id = p_message_id
       and m.delivery_type = 'public'
       and m.parent_id is null
  ) then
    raise exception 'post_not_found' using errcode = 'P0002';
  end if;

  return query
    select c.id, c.body, c.created_at
      from public.public_post_comments c
     where c.post_id = p_message_id
     order by c.created_at asc, c.id asc
     limit 100;
end;
$$;

create or replace function public.add_public_post_comment(p_message_id uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  new_id uuid;
  clean_body text := btrim(coalesce(p_body, ''));
begin
  if auth.uid() is null then
    raise exception 'login_required' using errcode = '42501';
  end if;
  if char_length(clean_body) < 1 or char_length(clean_body) > 1000 then
    raise exception 'invalid_comment' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.messages m
     where m.id = p_message_id
       and m.delivery_type = 'public'
       and m.parent_id is null
  ) then
    raise exception 'post_not_found' using errcode = 'P0002';
  end if;
  if exists (
    select 1 from public.blocked_words w
     where lower(clean_body) like '%' || lower(w.word) || '%'
  ) then
    raise exception 'blocked_content' using errcode = '22023';
  end if;
  if (
    select count(*) from public.send_log s
     where s.auth_id = auth.uid()
       and s.at > now() - interval '1 hour'
  ) >= 30 then
    raise exception 'rate_limited' using errcode = '54000';
  end if;

  insert into public.public_post_comments (post_id, author_auth_id, body)
  values (p_message_id, auth.uid(), clean_body)
  returning id into new_id;

  insert into public.send_log (auth_id) values (auth.uid());
  return new_id;
end;
$$;

revoke all on function public.get_public_post_comments(uuid) from public;
revoke all on function public.add_public_post_comment(uuid, text) from public, anon;
grant execute on function public.get_public_post_comments(uuid) to anon, authenticated;
grant execute on function public.add_public_post_comment(uuid, text) to authenticated;

notify pgrst, 'reload schema';
