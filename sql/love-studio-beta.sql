-- Love Letter Studio: paid-beta access and isolated code websites.
-- Requires setup.sql (public.users, public.admins/assert_admin) and security-hardening.sql (admin_audit).
-- Price intentionally starts blank; no Premium price is reused. Sales stay closed until Admin sets a PHP price,
-- enables requests, and at least one Donate payment channel is configured.

insert into public.settings (key, value) values
  ('love_studio_beta_price', ''),
  ('love_studio_beta_enabled', 'false')
on conflict (key) do nothing;

create table if not exists public.love_studio_beta_requests (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.users(id) on delete cascade,
  channel text not null check (channel in ('gcash','maya','paypal','custom')),
  payment_reference text not null check (char_length(btrim(payment_reference)) between 2 and 120),
  expected_amount numeric(10,2) not null check (expected_amount > 0),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null
);
create index if not exists love_studio_beta_requests_pending
  on public.love_studio_beta_requests (submitted_at desc) where status = 'pending';
create unique index if not exists love_studio_beta_one_pending_per_account
  on public.love_studio_beta_requests (profile_id) where status = 'pending';
alter table public.love_studio_beta_requests enable row level security;
revoke all on public.love_studio_beta_requests from public, anon, authenticated;

create table if not exists public.love_studio_beta_access (
  profile_id uuid primary key references public.users(id) on delete cascade,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users(id) on delete set null,
  request_id uuid unique references public.love_studio_beta_requests(id) on delete set null
);
alter table public.love_studio_beta_access enable row level security;
revoke all on public.love_studio_beta_access from public, anon, authenticated;

create table if not exists public.love_code_sites (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.users(id) on delete cascade,
  slug text not null unique,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  html text not null check (octet_length(html) between 1 and 2097152),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists love_code_sites_profile on public.love_code_sites(profile_id, created_at desc);
create index if not exists love_code_sites_published_slug on public.love_code_sites(slug) where is_published;
alter table public.love_code_sites enable row level security;
revoke all on public.love_code_sites from public, anon, authenticated;

create or replace function public._love_studio_profile_id() returns uuid
language sql stable security definer set search_path = public, pg_catalog as $$
  select u.id from public.users u where u.auth_id = auth.uid() limit 1
$$;
revoke all on function public._love_studio_profile_id() from public, anon, authenticated;

create or replace function public._assert_love_studio_access() returns uuid
language plpgsql stable security definer set search_path = public, pg_catalog as $$
declare v_profile uuid;
begin
  if auth.uid() is null then raise exception 'login_required' using errcode = '42501'; end if;
  select public._love_studio_profile_id() into v_profile;
  if v_profile is null then raise exception 'profile_required' using errcode = '42501'; end if;
  if not public.is_admin() and not exists (
    select 1 from public.love_studio_beta_access a where a.profile_id = v_profile
  ) then raise exception 'studio_beta_required' using errcode = '42501'; end if;
  return v_profile;
end $$;
revoke all on function public._assert_love_studio_access() from public, anon, authenticated;

create or replace function public.love_studio_beta_offer() returns json
language plpgsql stable security definer set search_path = public, pg_catalog as $$
declare v_price text; v_num numeric; v_channels boolean; v_configured boolean; v_enabled boolean;
begin
  select value into v_price from public.settings where key = 'love_studio_beta_price';
  if coalesce(v_price, '') ~ '^[0-9]{1,6}(\.[0-9]{1,2})?$' then
    v_num := v_price::numeric;
    if v_num <= 0 then v_num := null; end if;
  end if;
  select exists (
    select 1 from public.settings
    where key in ('donate_gcash_url','donate_maya_url','donate_paypal_url','donate_custom_url')
      and btrim(coalesce(value,'')) <> ''
  ) into v_channels;
  v_configured := v_num is not null and coalesce(v_channels,false);
  select coalesce(value,'false') = 'true' into v_enabled
    from public.settings where key = 'love_studio_beta_enabled';
  return json_build_object(
    'configured', coalesce(v_configured,false),
    'enabled', coalesce(v_enabled,false) and coalesce(v_configured,false),
    'price', case when v_num is not null then v_price else null end,
    'currency', 'PHP',
    'payment_channels_configured', coalesce(v_channels,false)
  );
end $$;

create or replace function public.love_studio_beta_status() returns json
language plpgsql stable security definer set search_path = public, pg_catalog as $$
declare v_profile uuid; v_access boolean; v_request text; v_offer json;
begin
  if auth.uid() is null then raise exception 'login_required' using errcode = '42501'; end if;
  v_profile := public._love_studio_profile_id();
  v_access := public.is_admin() or (v_profile is not null and exists (
    select 1 from public.love_studio_beta_access a where a.profile_id = v_profile
  ));
  select r.status into v_request from public.love_studio_beta_requests r
    where r.profile_id = v_profile order by r.submitted_at desc limit 1;
  v_offer := public.love_studio_beta_offer();
  return json_build_object(
    'has_access', coalesce(v_access,false),
    'request_status', v_request,
    'configured', coalesce((v_offer->>'configured')::boolean,false),
    'enabled', coalesce((v_offer->>'enabled')::boolean,false),
    'price', v_offer->>'price',
    'currency', 'PHP',
    'is_admin', public.is_admin()
  );
end $$;

create or replace function public.request_love_studio_beta_access(p_channel text, p_reference text) returns json
language plpgsql security definer set search_path = public, pg_catalog as $$
declare v_profile uuid; v_price text; v_amount numeric; v_enabled boolean; v_link text; v_id uuid;
begin
  if auth.uid() is null then raise exception 'login_required' using errcode = '42501'; end if;
  v_profile := public._love_studio_profile_id();
  if v_profile is null then raise exception 'profile_required' using errcode = '42501'; end if;
  if exists (select 1 from public.love_studio_beta_access a where a.profile_id = v_profile) then
    return json_build_object('status','approved','has_access',true);
  end if;
  if p_channel is null or p_channel not in ('gcash','maya','paypal','custom') then raise exception 'invalid_channel' using errcode = '22023'; end if;
  if p_reference is null or char_length(btrim(p_reference)) < 2 or char_length(btrim(p_reference)) > 120 then
    raise exception 'invalid_reference' using errcode = '22023';
  end if;
  select value into v_price from public.settings where key = 'love_studio_beta_price';
  if coalesce(v_price,'') !~ '^[0-9]{1,6}(\.[0-9]{1,2})?$' then raise exception 'beta_not_configured' using errcode = 'P0001'; end if;
  v_amount := v_price::numeric;
  if v_amount <= 0 then raise exception 'beta_not_configured' using errcode = 'P0001'; end if;
  select coalesce(value,'false') = 'true' into v_enabled from public.settings where key = 'love_studio_beta_enabled';
  if not coalesce(v_enabled,false) then raise exception 'beta_closed' using errcode = 'P0001'; end if;
  select value into v_link from public.settings where key = case p_channel
    when 'gcash' then 'donate_gcash_url' when 'maya' then 'donate_maya_url'
    when 'paypal' then 'donate_paypal_url' else 'donate_custom_url' end;
  if coalesce(btrim(v_link),'') = '' then raise exception 'payment_channel_unavailable' using errcode = 'P0001'; end if;
  select id into v_id from public.love_studio_beta_requests
    where profile_id = v_profile and status = 'pending' limit 1;
  if v_id is not null then return json_build_object('id',v_id,'status','pending'); end if;
  begin
    insert into public.love_studio_beta_requests(profile_id,channel,payment_reference,expected_amount)
      values(v_profile,p_channel,btrim(p_reference),v_amount) returning id into v_id;
  exception when unique_violation then
    select id into v_id from public.love_studio_beta_requests
      where profile_id = v_profile and status = 'pending' limit 1;
  end;
  return json_build_object('id',v_id,'status','pending');
end $$;

create or replace function public.admin_love_studio_beta_get() returns json
language plpgsql security definer set search_path = public, pg_catalog as $$
declare v_pending json; v_access json; v_offer json;
begin
  perform public.assert_admin();
  v_offer := public.love_studio_beta_offer();
  select coalesce(json_agg(x order by x.submitted_at desc),'[]'::json) into v_pending from (
    select r.id,u.username,r.channel,r.payment_reference,r.expected_amount,r.submitted_at
      from public.love_studio_beta_requests r join public.users u on u.id = r.profile_id
     where r.status = 'pending' order by r.submitted_at desc limit 100
  ) x;
  select coalesce(json_agg(x order by x.granted_at desc),'[]'::json) into v_access from (
    select u.username,a.granted_at from public.love_studio_beta_access a
      join public.users u on u.id = a.profile_id order by a.granted_at desc limit 100
  ) x;
  return json_build_object('offer',v_offer,'pending',v_pending,'access',v_access);
end $$;

create or replace function public.admin_love_studio_beta_set(p_price text, p_enabled boolean) returns boolean
language plpgsql security definer set search_path = public, pg_catalog as $$
declare v_price text := btrim(coalesce(p_price,'')); v_num numeric; v_channels boolean;
begin
  perform public.assert_admin();
  if v_price <> '' then
    if v_price !~ '^[0-9]{1,6}(\.[0-9]{1,2})?$' then raise exception 'invalid_price' using errcode = '22023'; end if;
    v_num := v_price::numeric;
    if v_num <= 0 then raise exception 'invalid_price' using errcode = '22023'; end if;
  end if;
  select exists (select 1 from public.settings where key in
    ('donate_gcash_url','donate_maya_url','donate_paypal_url','donate_custom_url') and btrim(coalesce(value,'')) <> '') into v_channels;
  if coalesce(p_enabled,false) and (v_price = '' or not coalesce(v_channels,false)) then
    raise exception 'configure_price_and_payment_channel_first' using errcode = 'P0001';
  end if;
  insert into public.settings(key,value) values
    ('love_studio_beta_price',v_price),('love_studio_beta_enabled',case when coalesce(p_enabled,false) then 'true' else 'false' end)
  on conflict(key) do update set value=excluded.value;
  perform public.admin_audit('love_studio_beta_configured','love_studio_beta',null,
    jsonb_build_object('enabled',coalesce(p_enabled,false),'price_configured',v_price <> ''));
  return true;
end $$;

create or replace function public.admin_review_love_studio_beta_request(p_request_id uuid, p_decision text) returns json
language plpgsql security definer set search_path = public, pg_catalog as $$
declare r public.love_studio_beta_requests%rowtype;
begin
  perform public.assert_admin();
  if p_decision is null or p_decision not in ('approve','reject') then raise exception 'invalid_decision' using errcode = '22023'; end if;
  select * into r from public.love_studio_beta_requests where id = p_request_id for update;
  if not found or r.status <> 'pending' then raise exception 'request_not_pending' using errcode = 'P0002'; end if;
  update public.love_studio_beta_requests set status = case when p_decision='approve' then 'approved' else 'rejected' end,
    reviewed_at = now(), reviewed_by = auth.uid() where id = r.id;
  if p_decision = 'approve' then
    insert into public.love_studio_beta_access(profile_id,granted_by,request_id)
      values(r.profile_id,auth.uid(),r.id)
      on conflict(profile_id) do nothing;
  end if;
  perform public.admin_audit('love_studio_beta_request_'||p_decision,'love_studio_beta_request',r.id,
    jsonb_build_object('channel',r.channel,'expected_amount',r.expected_amount));
  return json_build_object('id',r.id,'status',case when p_decision='approve' then 'approved' else 'rejected' end);
end $$;

create or replace function public.list_my_love_code_sites() returns json
language plpgsql stable security definer set search_path = public, pg_catalog as $$
declare v_profile uuid; v_result json;
begin
  if auth.uid() is null then raise exception 'login_required' using errcode = '42501'; end if;
  v_profile := public._love_studio_profile_id();
  select coalesce(json_agg(x order by x.created_at desc),'[]'::json) into v_result from (
    select id,slug,title,is_published,created_at,updated_at from public.love_code_sites
     where profile_id=v_profile order by created_at desc limit 50
  ) x;
  return v_result;
end $$;

create or replace function public.create_love_code_site(p_title text, p_html text) returns json
language plpgsql security definer set search_path = public, pg_catalog as $$
declare v_profile uuid; v_slug text; v_id uuid; v_tries integer := 0; v_title text := btrim(coalesce(p_title,''));
begin
  v_profile := public._assert_love_studio_access();
  if char_length(v_title) < 1 or char_length(v_title) > 80 then raise exception 'invalid_title' using errcode = '22023'; end if;
  if p_html is null or btrim(p_html) = '' or octet_length(p_html) > 2097152 then raise exception 'invalid_site_code' using errcode = '22023'; end if;
  loop
    v_tries := v_tries + 1;
    v_slug := encode(extensions.gen_random_bytes(16),'hex');
    begin
      insert into public.love_code_sites(profile_id,slug,title,html,is_published)
        values(v_profile,v_slug,v_title,p_html,true) returning id into v_id;
      exit;
    exception when unique_violation then
      if v_tries >= 4 then raise; end if;
    end;
  end loop;
  return json_build_object('id',v_id,'slug',v_slug,'is_published',true);
end $$;

create or replace function public.get_my_love_code_site(p_id uuid) returns json
language plpgsql stable security definer set search_path = public, pg_catalog as $$
declare v_profile uuid; s public.love_code_sites%rowtype;
begin
  v_profile := public._assert_love_studio_access();
  select * into s from public.love_code_sites where id=p_id and profile_id=v_profile;
  if not found then return json_build_object('found',false); end if;
  return json_build_object('found',true,'id',s.id,'title',s.title,'slug',s.slug,'html',s.html,'is_published',s.is_published);
end $$;

create or replace function public.update_love_code_site(p_id uuid, p_title text, p_html text) returns boolean
language plpgsql security definer set search_path = public, pg_catalog as $$
declare v_profile uuid; v_title text := btrim(coalesce(p_title,''));
begin
  v_profile := public._assert_love_studio_access();
  if char_length(v_title) < 1 or char_length(v_title) > 80 then raise exception 'invalid_title' using errcode = '22023'; end if;
  if p_html is null or btrim(p_html) = '' or octet_length(p_html) > 2097152 then raise exception 'invalid_site_code' using errcode = '22023'; end if;
  update public.love_code_sites set title=v_title,html=p_html,updated_at=now()
   where id=p_id and profile_id=v_profile;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  return true;
end $$;

create or replace function public.set_love_code_site_published(p_id uuid, p_published boolean) returns boolean
language plpgsql security definer set search_path = public, pg_catalog as $$
declare v_profile uuid;
begin
  if auth.uid() is null then raise exception 'login_required' using errcode = '42501'; end if;
  v_profile := public._love_studio_profile_id();
  if v_profile is null then raise exception 'profile_required' using errcode = '42501'; end if;
  if not exists (select 1 from public.love_code_sites where id=p_id and profile_id=v_profile) then raise exception 'not_found' using errcode = 'P0002'; end if;
  if coalesce(p_published,false) then perform public._assert_love_studio_access(); end if;
  update public.love_code_sites set is_published=coalesce(p_published,false),updated_at=now()
   where id=p_id and profile_id=v_profile;
  return true;
end $$;

create or replace function public.delete_love_code_site(p_id uuid) returns boolean
language plpgsql security definer set search_path = public, pg_catalog as $$
declare v_profile uuid;
begin
  if auth.uid() is null then raise exception 'login_required' using errcode = '42501'; end if;
  v_profile := public._love_studio_profile_id();
  if v_profile is null then raise exception 'profile_required' using errcode = '42501'; end if;
  delete from public.love_code_sites where id=p_id and profile_id=v_profile;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  return true;
end $$;

create or replace function public.get_love_code_site(p_slug text) returns json
language sql stable security definer set search_path = public, pg_catalog as $$
  select coalesce((select json_build_object('found',true,'title',s.title,'html',s.html)
    from public.love_code_sites s where s.slug=coalesce(p_slug,'') and s.is_published limit 1),
    json_build_object('found',false))
$$;

revoke all on function public.love_studio_beta_offer() from public;
revoke all on function public.love_studio_beta_status() from public, anon;
revoke all on function public.request_love_studio_beta_access(text,text) from public, anon;
revoke all on function public.admin_love_studio_beta_get() from public, anon;
revoke all on function public.admin_love_studio_beta_set(text,boolean) from public, anon;
revoke all on function public.admin_review_love_studio_beta_request(uuid,text) from public, anon;
revoke all on function public.list_my_love_code_sites() from public, anon;
revoke all on function public.create_love_code_site(text,text) from public, anon;
revoke all on function public.get_my_love_code_site(uuid) from public, anon;
revoke all on function public.update_love_code_site(uuid,text,text) from public, anon;
revoke all on function public.set_love_code_site_published(uuid,boolean) from public, anon;
revoke all on function public.delete_love_code_site(uuid) from public, anon;
revoke all on function public.get_love_code_site(text) from public;
grant execute on function public.love_studio_beta_offer() to anon, authenticated;
grant execute on function public.love_studio_beta_status() to authenticated;
grant execute on function public.request_love_studio_beta_access(text,text) to authenticated;
grant execute on function public.admin_love_studio_beta_get() to authenticated;
grant execute on function public.admin_love_studio_beta_set(text,boolean) to authenticated;
grant execute on function public.admin_review_love_studio_beta_request(uuid,text) to authenticated;
grant execute on function public.list_my_love_code_sites() to authenticated;
grant execute on function public.create_love_code_site(text,text) to authenticated;
grant execute on function public.get_my_love_code_site(uuid) to authenticated;
grant execute on function public.update_love_code_site(uuid,text,text) to authenticated;
grant execute on function public.set_love_code_site_published(uuid,boolean) to authenticated;
grant execute on function public.delete_love_code_site(uuid) to authenticated;
grant execute on function public.get_love_code_site(text) to anon, authenticated;

notify pgrst, 'reload schema';
