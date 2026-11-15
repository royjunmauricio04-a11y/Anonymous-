-- =====================================================================
-- DEEP FEATURES (v17.2) — Supabase > SQL Editor. Safe to run again.
-- v17.2 FIXES (mula sa source audit): (1) EXECUTE grant sa can_read_media para gumana ang
--         private voice read policy, (2) mark_message_opened param name p_message_id
--         (tugma sa frontend), (3) get_my_sent_receipts nagbabalik ng JSON ARRAY,
--         (4) Wall of Fame: WALA nang username sa public list, may image_url na.
-- Kasama: (1) Opened receipts — nakikita ng sender kung nabuksan na,
--         (2) Voice messages — PRIVATE bucket "msg-voice": authenticated upload,
--             max 5MB, audio lang; recipient at sender LANG ang pwedeng makinig
--             (signed URL, 1 oras ang validity),
--         (3) Wall of Fame — pwedeng i-share ng recipient ang magandang message sa public wall.
-- v17.1 FIX: send_message ay gumagamit na ng card_id/card_styles (shared design),
--         hindi ng lumang inline card, para hindi masira ang card designs.
-- Kailangan: setup.sql, safety-upgrade.sql, card-share-upgrade.sql, open-style-upgrade.sql.
-- =====================================================================

-- TIGIL agad na may malinaw na mensahe kung kulang ang mas lumang scripts
do $$ begin
  if to_regclass('public.card_styles') is null then raise exception 'Run card-share-upgrade.sql first (card_styles is missing)'; end if;
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'messages' and column_name = 'card_id') then
    raise exception 'Run card-share-upgrade.sql first (messages.card_id is missing)';
  end if;
  if to_regclass('public.message_senders') is null then raise exception 'Run safety-upgrade.sql first (message_senders is missing)'; end if;
end $$;

-- ---------- 1. OPENED RECEIPTS ----------
alter table public.messages add column if not exists opened_at timestamptz;

-- tinatawag ng app kapag binuksan ng recipient ang sealed letter
create or replace function public.mark_message_opened(p_message_id uuid)
returns void
language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if auth.uid() is null then raise exception 'login_required' using errcode = '42501'; end if;
  update public.messages set opened_at = now()
  where id = p_message_id and delivery_type = 'direct'
    and recipient_auth_id = auth.uid() and opened_at is null;
end $$;

-- listahan ng { message_id, opened_at } para sa mga direct message na naipadala mo (JSON array)
create or replace function public.get_my_sent_receipts()
returns json
language sql stable security definer set search_path = public, pg_catalog as $$
  select coalesce(json_agg(json_build_object('message_id', ms.message_id, 'opened_at', m.opened_at)), '[]'::json)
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

-- ---------- 2. VOICE MESSAGES (PRIVATE) ----------
alter table public.messages add column if not exists voice_url text;

-- PRIVATE bucket: hindi na public. Ang file URL ay hindi sapat para makinig —
-- kailangan ng signed URL na ibinibigay lang sa recipient at sender ng message.
insert into storage.buckets (id, name, public)
values ('msg-voice', 'msg-voice', false)
on conflict (id) do update set public = false;

drop policy if exists "msg-voice public read" on storage.objects;

-- upload: authenticated lang, audio lang, max 5MB
drop policy if exists "msg-voice upload" on storage.objects;
create policy "msg-voice upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'msg-voice'
    and content_type in ('audio/webm','audio/mp4','audio/mpeg','audio/aac','audio/ogg','audio/wav')
    and size <= 5242880
  );

-- media_files: tala kung aling message ang may-ari ng bawat voice file.
-- Sinusulat lang ng send_message (security definer); walang direktang access ang clients.
create table if not exists public.media_files (
  message_id uuid not null references public.messages(id) on delete cascade,
  bucket text not null,
  path text not null,
  created_at timestamptz not null default now(),
  unique (bucket, path)
);
alter table public.media_files enable row level security;
revoke all on public.media_files from anon, authenticated;

-- sino ang pwedeng makinig: ang recipient ng direct message, at ang mismong sender
create or replace function public.can_read_media(p_bucket text, p_path text)
returns boolean
language sql stable security definer set search_path = public, pg_catalog as $$
  select exists (
    select 1
    from public.media_files f
    join public.messages m on m.id = f.message_id
    where f.bucket = p_bucket and f.path = p_path
      and (m.recipient_auth_id = auth.uid()
        or exists (select 1 from public.message_senders ms
                   where ms.message_id = f.message_id and ms.sender_auth_id = auth.uid()))
  );
$$;
revoke all on function public.can_read_media(text, text) from public, anon;
grant execute on function public.can_read_media(text, text) to authenticated;   -- v17.2: kailangan ito ng storage RLS policy

-- storage RLS: pagbasa sa msg-voice ay para lang sa recipient/sender ng message na may-ari nito
drop policy if exists "msg-voice private read" on storage.objects;
create policy "msg-voice private read" on storage.objects
  for select to authenticated
  using (bucket_id = 'msg-voice' and public.can_read_media(bucket_id, name));

-- kung na-run mo na ang unang v17.0 at may naipadalang voice: ilipat ang lumang public URL
-- sa storage path + media_files para gumana pa rin sila sa ilalim ng private bucket
insert into public.media_files (message_id, bucket, path)
select id, 'msg-voice', regexp_replace(voice_url, '^https?://[^/]+/storage/v1/object/public/msg-voice/', '')
from public.messages
where voice_url like '%/storage/v1/object/public/msg-voice/%'
on conflict (bucket, path) do nothing;

update public.messages
set voice_url = regexp_replace(voice_url, '^https?://[^/]+/storage/v1/object/public/msg-voice/', '')
where voice_url like '%/storage/v1/object/public/msg-voice/%';

-- ---------- send_message: dagdag p_voice_url (storage path) + CARD FIX ----------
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
declare rec_auth uuid; rec_name text; new_id uuid; sender_card jsonb; sender_card_id uuid;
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
  -- p_image / p_voice_url: https URL (lumang format) o storage path sa private bucket (bago).
  -- Path: letters/digits/._-/ lang, walang '..', max 300 chars.
  if p_image is not null and not (
       (char_length(btrim(p_image)) <= 1000 and left(btrim(p_image), 8) = 'https://')
       or (btrim(p_image) ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,299}$' and btrim(p_image) not like '%..%')
     ) then
    raise exception 'invalid_image' using errcode = '22023';
  end if;
  if p_voice_url is not null and not (
       (char_length(btrim(p_voice_url)) <= 1000 and left(btrim(p_voice_url), 8) = 'https://')
       or (btrim(p_voice_url) ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,299}$' and btrim(p_voice_url) not like '%..%')
     ) then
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
  -- v17.1 CARD FIX: ang design ay stored ONCE sa card_styles at linked via card_id
  -- (kopya ng logic mula sa card-share-upgrade.sql — hindi inline card na sumasapaw dito)
  if coalesce(p_use_card, false) then
    select card_style into sender_card from public.users where auth_id = auth.uid() limit 1;
    if sender_card is not null then
      insert into public.card_styles (digest, style) values (md5(sender_card::text), sender_card) on conflict (digest) do nothing;
      select id into sender_card_id from public.card_styles where digest = md5(sender_card::text);
    end if;
  end if;
  insert into public.send_log (auth_id) values (auth.uid());
  insert into public.messages (to_name, to_key, delivery_type, recipient_auth_id, body, song, artist, art, preview, parent_id, card_id, open_style, image_url, voice_url)
  values (btrim(rec_name), lower(btrim(p_to_key)), p_type, rec_auth, btrim(p_body), btrim(p_song), btrim(p_artist), p_art, p_preview, p_parent_id, sender_card_id, nullif(btrim(coalesce(p_open_style, '')), ''), nullif(btrim(coalesce(p_image, '')), ''), nullif(btrim(coalesce(p_voice_url, '')), ''))
  returning id into new_id;
  -- itala ang private media (voice) sa media_files para alam ng RLS kung sino ang pwedeng makinig
  if p_voice_url is not null and left(btrim(p_voice_url), 8) <> 'https://' then
    insert into public.media_files (message_id, bucket, path) values (new_id, 'msg-voice', btrim(p_voice_url)) on conflict (bucket, path) do nothing;
  end if;
  if p_image is not null and left(btrim(p_image), 8) <> 'https://' then
    insert into public.media_files (message_id, bucket, path) values (new_id, 'msg-pics', btrim(p_image)) on conflict (bucket, path) do nothing;
  end if;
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
    'art', m.art, 'image_url', m.image_url, 'created_at', m.created_at, 'added_at', w.created_at
  ) order by w.created_at desc), '[]'::json)
  from public.wall_of_fame w
  join public.messages m on m.id = w.message_id
$;   -- v17.2: walang join sa users — walang username sa public wall

revoke all on function public.wall_add(uuid) from public, anon;
revoke all on function public.wall_remove(uuid) from public, anon;
revoke all on function public.wall_list() from public;
grant execute on function public.wall_add(uuid) to authenticated;
grant execute on function public.wall_remove(uuid) to authenticated;
grant execute on function public.wall_list() to anon, authenticated;

notify pgrst, 'reload schema';

-- Check: dapat EXACTLY ONE send_message lang ang lumabas (13 arguments, v17.1).
select p.oid::regprocedure as send_message_versions
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname = 'send_message';
