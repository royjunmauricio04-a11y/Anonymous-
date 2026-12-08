-- Donation channel configuration: public reads expose only payment links;
-- writes require a signed-in Supabase admin.
insert into public.settings (key, value) values
  ('donate_gcash_url', ''),
  ('donate_maya_url', ''),
  ('donate_paypal_url', ''),
  ('donate_custom_label', ''),
  ('donate_custom_url', '')
on conflict (key) do nothing;

create or replace function public.donation_links() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'gcash_url', coalesce((select value from public.settings where key = 'donate_gcash_url'), ''),
    'maya_url', coalesce((select value from public.settings where key = 'donate_maya_url'), ''),
    'paypal_url', coalesce((select value from public.settings where key = 'donate_paypal_url'), ''),
    'custom_label', coalesce((select value from public.settings where key = 'donate_custom_label'), ''),
    'custom_url', coalesce((select value from public.settings where key = 'donate_custom_url'), '')
  );
$$;
revoke all on function public.donation_links() from public;
grant execute on function public.donation_links() to anon, authenticated;

create or replace function public.admin_save_donation_links(
  p_gcash_url text,
  p_maya_url text,
  p_paypal_url text,
  p_custom_label text,
  p_custom_url text
) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_gcash text := btrim(coalesce(p_gcash_url, ''));
  v_maya text := btrim(coalesce(p_maya_url, ''));
  v_paypal text := btrim(coalesce(p_paypal_url, ''));
  v_label text := btrim(coalesce(p_custom_label, ''));
  v_custom text := btrim(coalesce(p_custom_url, ''));
  v_url_re constant text := '^https://[A-Za-z0-9][A-Za-z0-9.-]*(:[0-9]{1,5})?([/?#][^[:space:]<>"'']*)?$';
begin
  perform public.assert_admin();

  if length(v_gcash) > 500 or length(v_maya) > 500 or length(v_paypal) > 500 or length(v_custom) > 500 then
    raise exception 'payment links must be 500 characters or fewer';
  end if;
  if length(v_label) > 40 then raise exception 'custom label must be 40 characters or fewer'; end if;
  if (v_gcash <> '' and v_gcash !~* v_url_re)
     or (v_maya <> '' and v_maya !~* v_url_re)
     or (v_paypal <> '' and v_paypal !~* v_url_re)
     or (v_custom <> '' and v_custom !~* v_url_re) then
    raise exception 'payment links must be valid HTTPS URLs';
  end if;
  if v_custom <> '' and v_label = '' then
    raise exception 'a custom channel name is required when its link is set';
  end if;

  insert into public.settings (key, value) values
    ('donate_gcash_url', v_gcash),
    ('donate_maya_url', v_maya),
    ('donate_paypal_url', v_paypal),
    ('donate_custom_label', v_label),
    ('donate_custom_url', v_custom)
  on conflict (key) do update set value = excluded.value;
  return true;
end $$;
revoke all on function public.admin_save_donation_links(text, text, text, text, text) from public, anon;
grant execute on function public.admin_save_donation_links(text, text, text, text, text) to authenticated;
