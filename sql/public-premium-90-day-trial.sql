-- Public Premium beta: one 90-day trial per account, then paid access via the developer's configured payment method.
-- Applied to the connected Supabase project as public_premium_90_day_trial.

update public.settings set value = '90' where key = 'premium_trial_days';
update public.settings set value = 'After the one-time 3-month trial, message the developer for paid Premium access via the configured payment method.' where key = 'premium_pay_note';

create or replace function public.premium_status() returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.premium%rowtype; paid boolean; tri boolean; days integer;
begin
  if auth.uid() is null then raise exception 'login_required' using errcode = '42501'; end if;
  select * into p from public.premium where auth_id = auth.uid();
  paid := coalesce(p.premium_until, '-infinity') > now();
  tri := coalesce(p.trial_ends_at, '-infinity') > now();
  days := public._setting_int('premium_trial_days', 90);
  return json_build_object(
    'active', paid or tri,
    'source', case when paid then 'paid' when tri then 'trial' else 'none' end,
    'until', case when paid or tri then greatest(coalesce(p.premium_until, '-infinity'), coalesce(p.trial_ends_at, '-infinity')) end,
    'trial_available', p.trial_started_at is null and p.trial_ends_at is null and p.premium_until is null and days > 0,
    'trial_used', p.trial_started_at is not null or p.trial_ends_at is not null,
    'trial_days', days,
    'price', (select value from public.settings where key = 'premium_price'),
    'period_days', public._setting_int('premium_period_days', 30),
    'pay_note', (select value from public.settings where key = 'premium_pay_note'));
end $$;

create or replace function public.start_trial() returns json
language plpgsql security definer set search_path = public as $$
declare days integer;
begin
  if auth.uid() is null then raise exception 'login_required' using errcode = '42501'; end if;
  days := public._setting_int('premium_trial_days', 90);
  if days < 1 then raise exception 'trial_off' using errcode = 'P0001'; end if;
  insert into public.premium (auth_id) values (auth.uid()) on conflict do nothing;
  update public.premium set trial_started_at = now(), trial_ends_at = now() + make_interval(days => days), updated_at = now()
   where auth_id = auth.uid() and trial_started_at is null and trial_ends_at is null and premium_until is null;
  if not found then raise exception 'trial_used' using errcode = 'P0001'; end if;
  return public.premium_status();
end $$;
