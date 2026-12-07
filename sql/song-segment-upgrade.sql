-- Song segment selection for the main Anonymous composer.
-- Keeps the existing RPC signatures intact and adds exact overloads for new clients.

alter table public.messages
  add column if not exists song_start numeric,
  add column if not exists song_end numeric;

alter table public.messages drop constraint if exists messages_song_segment_bounds;
alter table public.messages add constraint messages_song_segment_bounds
  check (
    (song_start is null and song_end is null)
    or (
      song_start is not null and song_end is not null
      and song_start >= 0
      and song_end <= 300
      and song_end > song_start
    )
  );

create or replace function public.send_message(
  p_type text,
  p_to_name text,
  p_to_key text,
  p_body text,
  p_song text,
  p_artist text,
  p_song_start numeric,
  p_song_end numeric,
  p_art text default null,
  p_preview text default null,
  p_parent_id uuid default null,
  p_use_card boolean default false,
  p_open_style text default null,
  p_image text default null,
  p_voice_url text default null,
  p_from_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare new_id uuid;
begin
  if p_song_start is null or p_song_end is null
     or p_song_start < 0 or p_song_end > 300 or p_song_end <= p_song_start then
    raise exception 'invalid_song_segment' using errcode = '22023';
  end if;

  new_id := public.send_message(
    p_type, p_to_name, p_to_key, p_body, p_song, p_artist,
    p_art, p_preview, p_parent_id, p_use_card, p_open_style,
    p_image, p_voice_url, p_from_name
  );

  update public.messages
     set song_start = p_song_start, song_end = p_song_end
   where id = new_id;
  return new_id;
end;
$$;

create or replace function public.send_reply(
  p_parent_id uuid,
  p_body text,
  p_song text,
  p_artist text,
  p_song_start numeric,
  p_song_end numeric,
  p_art text default null,
  p_preview text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare new_id uuid;
begin
  if p_song_start is null or p_song_end is null
     or p_song_start < 0 or p_song_end > 300 or p_song_end <= p_song_start then
    raise exception 'invalid_song_segment' using errcode = '22023';
  end if;

  new_id := public.send_reply(
    p_parent_id, p_body, p_song, p_artist, p_art, p_preview
  );

  update public.messages
     set song_start = p_song_start, song_end = p_song_end
   where id = new_id;
  return new_id;
end;
$$;

grant execute on function public.send_message(text,text,text,text,text,text,numeric,numeric,text,text,uuid,boolean,text,text,text,text) to anon, authenticated;
grant execute on function public.send_reply(uuid,text,text,text,numeric,numeric,text,text) to anon, authenticated;
