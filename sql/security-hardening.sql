-- security-hardening.sql
-- Run after setup.sql and admin-upgrade.sql. Safe to run repeatedly.
-- Adds an admin-only audit trail without exposing private message contents.

create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor uuid not null references auth.users(id) on delete cascade,
  action text not null check (char_length(action) between 1 and 80),
  target_type text check (target_type is null or char_length(target_type) between 1 and 40),
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_created on public.admin_audit_log (created_at desc);
create index if not exists admin_audit_actor_created on public.admin_audit_log (actor, created_at desc);
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from public, anon, authenticated;

create or replace function public.admin_audit(
  p_action text,
  p_target_type text default null,
  p_target_id uuid default null,
  p_metadata jsonb default '{}'::jsonb
) returns boolean
language plpgsql security definer set search_path = public, pg_catalog as $$
declare clean jsonb;
begin
  perform public.assert_admin();
  if p_action is null or char_length(btrim(p_action)) < 1 then raise exception 'invalid_action'; end if;
  clean := case when jsonb_typeof(coalesce(p_metadata, '{}'::jsonb)) = 'object' then coalesce(p_metadata, '{}'::jsonb) else '{}'::jsonb end;
  insert into public.admin_audit_log(actor, action, target_type, target_id, metadata)
  values (auth.uid(), left(btrim(p_action), 80), nullif(left(btrim(coalesce(p_target_type, '')), 40), ''), p_target_id, clean);
  return true;
end $$;

create or replace function public.admin_audit_recent(p_limit integer default 100) returns json
language plpgsql security definer set search_path = public, pg_catalog as $$
declare out json;
begin
  perform public.assert_admin();
  select coalesce(json_agg(x order by x.created_at desc), '[]'::json) into out
    from (
      select id, action, target_type, target_id, metadata, created_at
        from public.admin_audit_log
       order by created_at desc
       limit greatest(1, least(coalesce(p_limit, 100), 200))
    ) x;
  return out;
end $$;

revoke all on function public.admin_audit(text, text, uuid, jsonb), public.admin_audit_recent(integer) from public, anon;
grant execute on function public.admin_audit(text, text, uuid, jsonb), public.admin_audit_recent(integer) to authenticated;

notify pgrst, 'reload schema';
