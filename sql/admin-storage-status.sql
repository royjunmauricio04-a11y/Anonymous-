-- Admin-only, read-only Storage inventory for the Maintenance Center.
-- Bucket names and aggregate counts are returned; object paths and filenames are never exposed.

create or replace function public.admin_storage_status() returns json
language plpgsql stable security definer set search_path = pg_catalog as $$
declare
  result json;
begin
  perform public.assert_admin();

  select pg_catalog.json_build_object(
    'buckets', coalesce((
      select pg_catalog.json_agg(
        pg_catalog.json_build_object(
          'name', b.name,
          'public', b.public,
          'file_size_limit', b.file_size_limit,
          'allowed_mime_types', b.allowed_mime_types,
          'object_count', coalesce(o.object_count, 0)
        ) order by b.name
      )
      from storage.buckets as b
      left join (
        select so.bucket_id, pg_catalog.count(*) as object_count
        from storage.objects as so
        where not so.is_delete_marker and so.archived_at is null
        group by so.bucket_id
      ) as o on o.bucket_id = b.id
    ), '[]'::json)
  ) into result;

  return result;
end;
$$;

revoke all on function public.admin_storage_status() from public, anon;
grant execute on function public.admin_storage_status() to authenticated;

notify pgrst, 'reload schema';
