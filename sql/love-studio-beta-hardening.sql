-- Love Letter Studio: keep the Studio admin-only while the paid beta is closed,
-- and prevent a payment-provider reference from granting access twice.
-- Apply after love-studio-beta.sql; no existing user data is modified.
-- References are unique per provider/channel because providers have separate ID namespaces.

create unique index if not exists love_studio_beta_active_payment_reference
  on public.love_studio_beta_requests (channel, lower(btrim(payment_reference)))
  where status in ('pending','approved');

create or replace function public._assert_love_studio_access() returns uuid
language plpgsql stable security definer set search_path = public, pg_catalog as $$
declare v_profile uuid;
begin
  if auth.uid() is null then raise exception 'login_required' using errcode = '42501'; end if;
  select public._love_studio_profile_id() into v_profile;
  if v_profile is null then raise exception 'profile_required' using errcode = '42501'; end if;
  if not public.is_admin() and not coalesce((public.love_studio_beta_offer()->>'enabled')::boolean,false) then
    raise exception 'beta_closed' using errcode = '42501';
  end if;
  if not public.is_admin() and not exists (
    select 1 from public.love_studio_beta_access a where a.profile_id = v_profile
  ) then raise exception 'studio_beta_required' using errcode = '42501'; end if;
  return v_profile;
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
    if v_id is null then raise exception 'payment_reference_already_used' using errcode = '23505'; end if;
  end;
  return json_build_object('id',v_id,'status','pending');
end $$;

notify pgrst, 'reload schema';
