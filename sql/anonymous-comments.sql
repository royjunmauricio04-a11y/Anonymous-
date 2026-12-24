-- Extend the existing public comments feature without replacing or deleting data.
-- Also supports holding a comment to delete it when you are its author.
-- Commenter identity stays server-side and is never returned by the public read RPC.

begin;

-- The existing table stores author_auth_id, but clients receive no direct table access.
alter table public.public_post_comments enable row level security;
revoke all on table public.public_post_comments from public, anon, authenticated;

drop function if exists public.list_public_post_comments(uuid);
create or replace function public.list_public_post_comments(p_parent_message_id uuid)
returns table (id uuid, parent_message_id uuid, body text, created_at timestamptz, can_delete boolean)
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select c.id, c.post_id, c.body, c.created_at, c.author_auth_id = auth.uid()
    from public.public_post_comments c
   where c.post_id = p_parent_message_id
     and exists (
       select 1 from public.messages m
        where m.id = p_parent_message_id
          and m.delivery_type = 'public'
          and m.parent_id is null
     )
   order by c.created_at asc, c.id asc
   limit 200;
$$;
revoke all on function public.list_public_post_comments(uuid) from public;
grant execute on function public.list_public_post_comments(uuid) to anon, authenticated;

-- Preserve the existing UUID return type and argument names so current callers
-- remain compatible, while requiring a claimed profile for new public comments.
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
  if not exists (
    select 1 from public.users u where u.auth_id = auth.uid()
  ) then
    raise exception 'claim_required' using errcode = '42501';
  end if;
  if char_length(clean_body) < 1 or char_length(clean_body) > 800 then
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
revoke all on function public.add_public_post_comment(uuid, text) from public, anon;
grant execute on function public.add_public_post_comment(uuid, text) to authenticated;

create or replace function public.delete_public_post_comment(p_comment_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if auth.uid() is null then
    raise exception 'login_required' using errcode = '42501';
  end if;
  delete from public.public_post_comments
   where id = p_comment_id
     and author_auth_id = auth.uid();
  return found;
end;
$$;
revoke all on function public.delete_public_post_comment(uuid) from public, anon;
grant execute on function public.delete_public_post_comment(uuid) to authenticated;

commit;
