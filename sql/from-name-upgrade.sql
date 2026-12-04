-- Anonymous v20: optional public sender hint
-- This stores only the optional text entered by the sender; it is not the sender's account name.
-- The function is self-contained so there is only one send_message overload.

alter table public.messages add column if not exists from_name text;
alter table public.messages drop constraint if exists messages_from_name_length;
alter table public.messages add constraint messages_from_name_length
  check (from_name is null or char_length(btrim(from_name)) between 1 and 40);

drop function if exists public.send_message(text,text,text,text,text,text,text,text,uuid,boolean,text,text,text);

create or replace function public.send_message(
  p_type text, p_to_name text, p_to_key text, p_body text,
  p_song text, p_artist text, p_art text default null, p_preview text default null,
  p_parent_id uuid default null, p_use_card boolean default false,
  p_open_style text default null, p_image text default null,
  p_voice_url text default null, p_from_name text default null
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
  if p_type <> 'public' and nullif(btrim(coalesce(p_from_name,'')), '') is not null then raise exception 'from_name_public_only' using errcode = '22023'; end if;
  if p_from_name is not null and char_length(btrim(p_from_name)) > 40 then raise exception 'invalid_from_name' using errcode = '22023'; end if;
  if p_open_style is not null and p_open_style not in ('classic','unfold','envelope','tear','postcard','scroll') then raise exception 'invalid_open_style' using errcode = '22023'; end if;
  if p_image is not null and not ((char_length(btrim(p_image)) <= 1000 and left(btrim(p_image), 8) = 'https://') or (btrim(p_image) ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,299}$' and btrim(p_image) not like '%..%')) then raise exception 'invalid_image' using errcode = '22023'; end if;
  if p_voice_url is not null and not ((char_length(btrim(p_voice_url)) <= 1000 and left(btrim(p_voice_url), 8) = 'https://') or (btrim(p_voice_url) ~ '^[A-Za-z0-9][A-Za-z0-9._/-]{0,299}$' and btrim(p_voice_url) not like '%..%')) then raise exception 'invalid_voice' using errcode = '22023'; end if;
  if exists (select 1 from public.blocked_words w where lower(p_body || ' ' || p_to_name) like '%' || lower(w.word) || '%') then raise exception 'blocked_content' using errcode = '22023'; end if;
  if (select count(*) from public.send_log where auth_id = auth.uid() and at > now() - interval '1 hour') >= 30 then raise exception 'rate_limited' using errcode = '54000'; end if;
  if p_type = 'direct' then
    select auth_id, username into rec_auth, rec_name from public.users where username_key = lower(btrim(p_to_key)) and auth_id is not null limit 1;
    if rec_auth is null then raise exception 'recipient_not_found' using errcode = 'P0002'; end if;
    if exists (select 1 from public.blocks where recipient_auth_id = rec_auth and blocked_auth_id = auth.uid()) then raise exception 'blocked_sender' using errcode = 'P0001'; end if;
  else
    rec_auth := null; rec_name := btrim(p_to_name);
  end if;
  if p_parent_id is not null then
    if p_type <> 'public' then raise exception 'parent_public_only'; end if;
    if not exists (select 1 from public.messages where id = p_parent_id and delivery_type = 'public') then raise exception 'parent_not_found'; end if;
  end if;
  if coalesce(p_use_card, false) then
    select card_style into sender_card from public.users where auth_id = auth.uid() limit 1;
    if sender_card is not null then
      insert into public.card_styles (digest, style) values (md5(sender_card::text), sender_card) on conflict (digest) do nothing;
      select id into sender_card_id from public.card_styles where digest = md5(sender_card::text);
    end if;
  end if;
  insert into public.send_log (auth_id) values (auth.uid());
  insert into public.messages (to_name, to_key, delivery_type, recipient_auth_id, body, song, artist, art, preview, parent_id, card_id, open_style, image_url, voice_url, from_name)
  values (btrim(rec_name), lower(btrim(p_to_key)), p_type, rec_auth, btrim(p_body), btrim(p_song), btrim(p_artist), p_art, p_preview, p_parent_id, sender_card_id, nullif(btrim(coalesce(p_open_style, '')), ''), nullif(btrim(coalesce(p_image, '')), ''), nullif(btrim(coalesce(p_voice_url, '')), ''), case when p_type = 'public' then nullif(btrim(coalesce(p_from_name, '')), '') else null end)
  returning id into new_id;
  if p_voice_url is not null and left(btrim(p_voice_url), 8) <> 'https://' then insert into public.media_files (message_id, bucket, path) values (new_id, 'msg-voice', btrim(p_voice_url)) on conflict (bucket, path) do nothing; end if;
  if p_image is not null and left(btrim(p_image), 8) <> 'https://' then insert into public.media_files (message_id, bucket, path) values (new_id, 'msg-pics', btrim(p_image)) on conflict (bucket, path) do nothing; end if;
  if p_type = 'direct' then insert into public.message_senders (message_id, sender_auth_id) values (new_id, auth.uid()); end if;
  return new_id;
end $$;

revoke all on function public.send_message(text,text,text,text,text,text,text,text,uuid,boolean,text,text,text,text) from public, anon;
grant execute on function public.send_message(text,text,text,text,text,text,text,text,uuid,boolean,text,text,text,text) to authenticated;
