-- Premium link analytics: privacy-safe metadata only.
-- No raw IP, exact location, phone model, device ID, or sender identity.
-- Safe to apply after the existing profile/safety/premium migrations.

alter table if exists public.link_view_log
  add column if not exists source text,
  add column if not exists phone_brand text,
  add column if not exists region_hint text;

-- Preserve the old two-argument client contract while adding metadata support.
drop function if exists public.record_link_view(text, text, text, text, text);
drop function if exists public.record_link_view(text, text);

create or replace function public.record_link_view(
  p_username text,
  p_viewer_key text default null,
  p_source text default null,
  p_phone_brand text default null,
  p_region_hint text default null
)
returns integer
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  n integer;
  uid uuid;
  v_key text;
  v_source text;
  v_brand text;
  v_region text;
begin
  if p_username is null or char_length(btrim(p_username)) < 3 then return 0; end if;
  v_key := left(btrim(coalesce(p_viewer_key, '')), 80);
  v_source := case lower(btrim(coalesce(p_source, '')))
    when 'tiktok' then 'TikTok'
    when 'instagram' then 'Instagram'
    when 'facebook' then 'Facebook'
    when 'messenger' then 'Messenger'
    when 'youtube' then 'YouTube'
    when 'direct' then 'Direct'
    else 'Unknown'
  end;
  v_brand := case lower(btrim(coalesce(p_phone_brand, '')))
    when 'apple' then 'Apple'
    when 'samsung' then 'Samsung'
    when 'xiaomi' then 'Xiaomi'
    when 'oppo' then 'OPPO'
    when 'vivo' then 'vivo'
    when 'huawei' then 'Huawei'
    when 'google' then 'Google'
    else 'Unknown'
  end;
  -- This is a client-provided coarse locale/timezone hint, never a precise location.
  v_region := left(regexp_replace(btrim(coalesce(p_region_hint, '')), '[^A-Za-z0-9_./+ -]', '', 'g'), 80);

  select id, link_views into uid, n from public.users
   where lower(username) = lower(btrim(p_username)) limit 1;
  if uid is null then return 0; end if;
  if v_key <> '' and exists (
       select 1 from public.link_view_log
        where owner_id = uid and viewer_key = v_key and at > now() - interval '20 hours') then
    return coalesce(n, 0);
  end if;

  update public.users
     set link_views = coalesce(link_views, 0) + 1
   where id = uid
  returning link_views into n;

  insert into public.link_view_log (owner_id, viewer_key, source, phone_brand, region_hint)
    values (uid, nullif(v_key, ''), v_source, v_brand, nullif(v_region, ''));
  return coalesce(n, 0);
end;
$$;

-- Keep older clients working if they still send only username + viewer key.
create or replace function public.record_link_view(p_username text, p_viewer_key text)
returns integer
language sql
security definer
set search_path = public, pg_catalog
as $$
  select public.record_link_view(p_username, p_viewer_key, null, null, null);
$$;

revoke all on function public.record_link_view(text, text) from public, anon;
revoke all on function public.record_link_view(text, text, text, text, text) from public, anon;
grant execute on function public.record_link_view(text, text), public.record_link_view(text, text, text, text, text) to anon, authenticated;

create or replace function public.my_recent_views()
returns json
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select coalesce(json_agg(json_build_object(
    'at', q.at,
    'source', case when public._is_premium(auth.uid()) then q.source else null end,
    'phone_brand', case when public._is_premium(auth.uid()) then q.phone_brand else null end,
    'region_hint', case when public._is_premium(auth.uid()) then q.region_hint else null end,
    'repeat_count', case when public._is_premium(auth.uid()) and q.viewer_key is not null then (
      select count(*) from public.link_view_log x where x.owner_id = q.owner_id and x.viewer_key = q.viewer_key
    ) else null end
  ) order by q.at desc), '[]'::json)
  from (
    select l.owner_id, l.viewer_key, l.at, l.source, l.phone_brand, l.region_hint
      from public.link_view_log l
     where l.owner_id = (select u.id from public.users u where u.auth_id = auth.uid() limit 1)
     order by l.at desc
     limit (case when public._is_premium(auth.uid()) then 50 else 5 end)
  ) q;
$$;

revoke all on function public.my_recent_views() from public, anon;
grant execute on function public.my_recent_views() to authenticated;

-- Existing safety-upgrade cleanup removes records older than 60 days.
notify pgrst, 'reload schema';
