-- =====================================================================
-- OPEN STYLE UPGRADE (v16.2) — Supabase > SQL Editor. Safe to run again.
-- Ang sender ng message ang pipili kung paano bubuksan ang message:
-- classic, unfold, envelope, tear, postcard, scroll.
-- Kasama rin: photo attachment (Supabase Storage bucket "msg-pics", authenticated-only upload, max 5MB, JPEG/PNG/WebP/GIF).
-- Kailangan: setup.sql (base).
-- =====================================================================

-- ---------- bagong columns sa messages ----------
alter table public.messages add column if not exists open_style text;
alter table public.messages add column if not exists image_url text;

-- ---------- storage bucket para sa photos ng senders ----------
insert into storage.buckets (id, name, public)
values ('msg-pics', 'msg-pics', true)
on conflict (id) do nothing;

-- Public image viewing
drop policy if exists "msg-pics public read" on storage.objects;
create policy "msg-pics public read" on storage.objects
  for select using (bucket_id = 'msg-pics');

-- Upload: AUTHENTICATED ONLY (walang unrestricted anonymous upload).
-- Max 5 MB, JPEG/PNG/WebP/GIF lang. Ang send page ay gumagawa muna ng
-- anonymous Supabase session (authenticated role) bago mag-upload, kaya ok ito.
drop policy if exists "msg-pics anon upload" on storage.objects;
drop policy if exists "msg-pics upload" on storage.objects;
create policy "msg-pics upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'msg-pics'
    and content_type in ('image/jpeg','image/png','image/webp','image/gif')
    and size <= 5242880
  );

-- ---------- send_message: dagdag p_open_style + p_image ----------
-- ONLY ONE send_message may exist (dalawang bersyon = HTTP 300 sa lahat ng send).
drop function if exists public.send_message(text,text,text,text,text,text,text,text);
drop function if exists public.send_message(text,text,text,text,text,text,text,text,uuid);
drop function if exists public.send_message(text,text,text,text,text,text,text,text,uuid,boolean);
drop function if exists public.send_message(text,text,text,text,text,text,text,text,uuid,boolean,text,text);
create or replace function public.send_message(
  p_type text, p_to_name text, p_to_key text, p_body text,
  p_song text, p_artist text, p_art text default null, p_preview text default null,
  p_parent_id uuid default null, p_use_card boolean default false,
  p_open_style text default null, p_image text default null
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
  insert into public.messages (to_name, to_key, delivery_type, recipient_auth_id, body, song, artist, art, preview, parent_id, card, open_style, image_url)
  values (btrim(rec_name), lower(btrim(p_to_key)), p_type, rec_auth, btrim(p_body), btrim(p_song), btrim(p_artist), p_art, p_preview, p_parent_id, sender_card, nullif(btrim(coalesce(p_open_style, '')), ''), nullif(btrim(coalesce(p_image, '')), ''))
  returning id into new_id;
  if p_type = 'direct' then   -- private code so the receiver can block abuse; never shown in the app
    insert into public.message_senders (message_id, sender_auth_id) values (new_id, auth.uid());
  end if;
  return new_id;
end $$;
revoke all on function public.send_message(text,text,text,text,text,text,text,text,uuid,boolean,text,text) from public, anon;
grant execute on function public.send_message(text,text,text,text,text,text,text,text,uuid,boolean,text,text) to authenticated;

notify pgrst, 'reload schema';
