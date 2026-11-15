-- =====================================================================
-- v17.4: SHARED rate limit para sa Support Buddy (database-backed)
-- Kasama ng bagong Edge Function code. Safe to run again.
-- =====================================================================

create table if not exists public.chat_rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 0
);
revoke all on public.chat_rate_limits from anon, authenticated;

create or replace function public.chat_rate_ok(p_key text, p_max int default 25, p_secs int default 600)
returns boolean
language plpgsql security definer set search_path = public as $$
declare v int;
begin
  if p_key is null or btrim(p_key) = '' then return true; end if;
  insert into public.chat_rate_limits (key, window_start, hits)
    values (left(btrim(p_key), 120), now(), 1)
  on conflict (key) do update
    set hits = case when chat_rate_limits.window_start < now() - make_interval(secs => greatest(p_secs, 1))
                    then 1 else chat_rate_limits.hits + 1 end,
        window_start = case when chat_rate_limits.window_start < now() - make_interval(secs => greatest(p_secs, 1))
                    then now() else chat_rate_limits.window_start end
  returning hits into v;
  return v <= greatest(p_max, 1);
end $$;

revoke all on function public.chat_rate_ok(text, int, int) from public, anon, authenticated;

-- auto-cleanup ng lumang rows (pg_cron)
do $$ begin perform cron.unschedule('anonymous-chat-rate-cleanup'); exception when others then null; end $$;
select cron.schedule('anonymous-chat-rate-cleanup', '*/15 * * * *',
  $q$delete from public.chat_rate_limits where window_start < now() - interval '1 hour'$q$);
