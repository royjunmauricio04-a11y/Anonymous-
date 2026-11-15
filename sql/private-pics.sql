-- =====================================================================
-- v17.3: PRIVATE na ang photo bucket (msg-pics) — signed URL lang para
-- sa recipient at sender ng message (pareho ng msg-voice).
-- I-run AFTER deep-features.sql. Safe to run again.
-- =====================================================================

-- 1. Gawing private ang bucket
update storage.buckets set public = false where id = 'msg-pics';

-- 2. Tanggalin ang LAHAT ng public read policies sa msg-pics (kahit anong pangalan)
do $$
declare r record;
begin
  for r in select policyname from pg_policies
           where schemaname = 'storage' and tablename = 'objects'
             and policyname like '%msg-pics%' and cmd = 'SELECT'
  loop
    execute format('drop policy if exists %I on storage.objects', r.policyname);
  end loop;
end $$;

-- 3. Bagong private read policy: recipient at sender lang ng message ang makakakita
create policy "msg-pics private read"
on storage.objects for select to authenticated
using (bucket_id = 'msg-pics' and public.can_read_media('msg-pics', name));

-- 4. Migration: gawing storage path ang mga lumang public photo URLs,
--    at i-enroll sila sa media_files (para gumana ang can_read_media)
do $$
begin
  if to_regclass('public.media_files') is null then
    raise exception 'Patakbuhin muna ang deep-features.sql (kailangan ng media_files table)';
  end if;
  update public.messages
     set image_url = regexp_replace(image_url, '^.*object/public/msg-pics/', '')
   where image_url like '%object/public/msg-pics/%';
  insert into public.media_files (message_id, bucket, path)
  select m.id, 'msg-pics', m.image_url
    from public.messages m
   where m.image_url is not null
     and m.image_url not like 'http%'
     and m.delivery_type = 'direct'
  on conflict (bucket, path) do nothing;
end $$;

-- 5. Check (dapat may linya na nagsasabing private na)
select id, public from storage.buckets where id = 'msg-pics';
