-- =====================================================================
-- DEEP FEATURES (v17.0) — Supabase > SQL Editor. Safe to run again.
-- Kasama: (1) Opened receipts — nakikita ng sender kung nabuksan na,
--         (2) Voice messages — bucket "msg-voice" (authenticated, max 5MB, audio lang),
--         (3) Wall of Fame — pwedeng i-share ng recipient ang magandang message sa public wall.
-- Kailangan: setup.sql at open-style-upgrade.sql (na-run mo na).
-- =====================================================================

-- ---------- 1. OPENED RECEIPTS ----------
alter table public.messages add column if not exists opened_at timestamptz;

-- tinatawag ng app kapag binuksan ng recipient ang sealed letter
create or replace function public.mark_message_opened(p_id uuid)
returns void
language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if auth.uid() is null then raise exception 'login_required' using errcode = '42501'; end if;
  update public.messages set opened_at = now()
  where id = p_id and delivery_type = 'direct'
    and recipient_auth_id = auth.uid() and opened_at is null;
end $$;

-- mapa ng { message_id: opened_at } para sa mga direct message na naipadala mo
create or replace function public.get_my_sent_receipts()
returns json
language sql stable security definer set search_path = public, pg_catalog as $$
  select coalesce(json_object_agg(ms.message_id, m.opened_at), '{}'::json)
  from public.message_senders ms
  join public.messages m on m.id = ms.message_id
  where ms.sender_auth_id = auth.uid()
    and m.delivery_type = 'direct' and m.opened_at is not null
    and m.opened_at > now() - interval '7 days'
$$;

revoke all on function public.mark_message_opened(uuid) FROM public, anon;
revoke all on function public.get_my_sent_receipts() FROM public, anon;
grant execute on function public.mark_message_opened(uuid) to authenticated;
grant execute on function public.get_my_sent_receipts() to authenticated;

-- ---------- 2. VOICE MESSAGES ----------
alter table public.messages add column if not exists voice_url text;

insert into storage.buckets (id, name, public)
values ('msg-voice', 'msg-voice', true)
on conflict (id) do nothing;

drop policy if exists "msg-voice public read" on storage.objects;
create policy "msg-voice public read" on storage.objects
  for select using (bucket_id = 'msg-voice');

drop policy if exists "msg-voice upload" on storage.objects;
create policy "msg-voice upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'msg-voice'
    and content_type in ('audio/webm','audio/mp4','audio/mpeg','audio/aac','audio/ogg','audio/wav')
    and size <= 5242880
  );

-- ---------- send_message: dagdag p_voice_url ----------
-- ONLY ONE send_message may exist (dalawang bersyon = HTTP 300 sa lahat ng send).
drop function if exists public.send_message(text,text,text,text,text,text,text,text);
drop function if exists public.send_message(text,text,text,text,text,text,text,text,uuid);
drop function if exists public.send_message(text,text,text,text,text,text,text,text,uuid,boolean);
drop function if exists public.send_message(text,text,text,text,text,text,text,text,uuid,boolean,text,text);
create or replace function public.send_message(
  p_type text, p_to_name text, p_to_key text, p_body text,
  p_song text, p_artist text, p_art text default null, p_preview text default null,
  p_parent_id uuid default null, p_use_card boolean default false,
  p_open_style text default null, p_image text default null,
  p_voice_url text default null
) returns uuid
language plpgsql security definer set search_path = public, pg_catalog as $$
declare rec_auth uuid; rec_name text; new_id uuid; sender_card jsonb;
begin
  if auth.uid() is null then raise exception 'login_required' using errcode = '42501'; end if;
  if p_type not in ('public','direct') then raise exception 'invalid_delivery_type'; end if;
  if char_length(btrim(coalesce(p_body,''))) < 1 or char_length(p_body) > 5000 then raise exception 'invalid_message'; end if;
  if char_length(btrim(coalesce(p_to_name,''))) < 1 or char_length(p_to_name) > 40 then raise exception 'invalid_recipient'; end if;
  if char_length(btrim(coalesce(p_song,''))) < 1 or char_length(p_song) > 200 then raise exception 'invalid_song'; end if;
  if char_length(btrim(coalesce(p_artist,''))) < 1 or char_length(p_artist) > 200 then raise exception 'invalid_artist'; end if;
  if p_open_style is not null and p_open_style not in ('classic','unfold','envelope','tear','postcard','scroll') then
    raise exception 'invalid_open_style' using errcode = '22023';
  end if;
  if p_image is not null and (char_length(btrim(p_image)) > 1000 or left(btrim(p_image), 8) <> 'https://') then
    raise exception 'invalid_image' using errcode = '22023';
  end if;
  if p_voice_url is not null and (char_length(btrim(p_voice_url)) > 1000 or left(btrim(p_voice_url), 8) <> 'https://') then
    raise exception 'invalid_voice' using errcode = '22023';
  end if;
  if exists (select 1 from public.blocked_words w
              where lower(p_body || ' ' || p_to_name) like '%' || lower(w.word) || '%') then
    raise exception 'blocked_content' using errcode = '22023';
  end if;
  if (select count(*) from public.send_log where auth_id = auth.uid() and at > now() - interval '1 hour') >= 30 then
    raise exception 'rate_limited' using errcode = '54000';
  end if;
  if p_type = 'direct' then
    select auth_id, username into rec_auth, rec_name from public.users
     where username_key = lower(btrim(p_to_key)) and auth_id is not null limit 1;
    if rec_auth is null then raise exception 'recipient_not_found' using errcode = 'P0002'; end if;
    if exists (select 1 from public.blocks where recipient_auth_id = rec_auth and blocked_auth_id = auth.uid()) then
      raise exception 'blocked_sender' using errcode = 'P0001';
    end if;
  else
    rec_auth := null; rec_name := btrim(p_to_name);
  end if;
  if p_parent_id is not null then
    if p_type <> 'public' then raise exception 'parent_public_only'; end if;
    if not exists (select 1 from public.messages where id = p_parent_id and delivery_type = 'public') then
      raise exception 'parent_not_found';
    end if;
  end if;
  if coalesce(p_use_card, false) then
    select card_style into sender_card from public.users where auth_id = auth.uid() limit 1;
  end if;
  insert into public.send_log (auth_id) values (auth.uid());
  insert into public.messages (to_name, to_key, delivery_type, recipient_auth_id, body, song, artist, art, preview, parent_id, card, open_style, image_url, voice_url)
  values (btrim(rec_name), lower(btrim(p_to_key)), p_type, rec_auth, btrim(p_body), btrim(p_song), btrim(p_artist), p_art, p_preview, p_parent_id, sender_card, nullif(btrim(coalesce(p_open_style, '')), ''), nullif(btrim(coalesce(p_image, '')), ''), nullif(btrim(coalesce(p_voice_url, '')), ''))
  returning id into new_id;
  if p_type = 'direct' then   -- private code so the receiver can block abuse; never shown in the app
    insert into public.message_senders (message_id, sender_auth_id) values (new_id, auth.uid());
  end if;
  return new_id;
end $$;
revoke all on function public.send_message(text,text,text,text,text,text,text,text,uuid,boolean,text,text,text) from public, anon;
grant execute on function public.send_message(text,text,text,text,text,text,text,text,uuid,boolean,text,text,text) to authenticated;

-- ---------- 3. WALL OF FAME ----------
create table if not exists public.wall_of_fame (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null unique references public.messages(id) on delete cascade,
  added_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists wall_added_at on public.wall_of_fame (created_at desc);
alter table public.wall_of_fame enable row level security;
revoke all on public.wall_of_fame from anon, authenticated;   -- access lang via RPCs

-- ang RECIPIENT lang ng private message ang pwedeng mag-share nito
create or replace function public.wall_add(p_message_id uuid)
returns void
language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if auth.uid() is null then raise exception 'login_required' using errcode = '42501'; end if;
  if not exists (select 1 from public.messages
                 where id = p_message_id and delivery_type = 'direct'
                   and recipient_auth_id = auth.uid()) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  insert into public.wall_of_fame (message_id, added_by)
  values (p_message_id, auth.uid())
  on conflict (message_id) do nothing;
end $$;

create or replace function public.wall_remove(p_message_id uuid)
returns void
language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if auth.uid() is null then raise exception 'login_required' using errcode = '42501'; end if;
  delete from public.wall_of_fame where message_id = p_message_id and added_by = auth.uid();
end $$;

-- public na listahan ng Wall of Fame
create or replace function public.wall_list()
returns json
language sql stable security definer set search_path = public, pg_catalog as $$
  select coalesce(json_agg(json_build_object(
    'message_id', w.message_id, 'body', m.body, 'song', m.song, 'artist', m.artist,
    'art', m.art, 'created_at', m.created_at, 'added_at', w.created_at,
    'shared_by', u.username
  ) order by w.created_at desc), '[]'::json)
  from public.wall_of_fame w
  join public.messages m on m.id = w.message_id
  join public.users u on u.auth_id = w.added_by
$$;

revoke all on function public.wall_add(uuid) from public, anon;
revoke all on function public.wall_remove(uuid) from public, anon;
revoke all on function public.wall_list() from public;
grant execute on function public.wall_add(uuid) to authenticated;
grant execute on function public.wall_remove(uuid) to authenticated;
grant execute on function public.wall_list() to anon, authenticated;

notify pgrst, 'reload schema';
