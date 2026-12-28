create table if not exists abacus.practice_videos (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 160),
  description text not null default '' check (char_length(description) <= 2000),
  object_path text not null unique,
  mime_type text not null check (mime_type in ('video/mp4','video/webm','video/quicktime')),
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 524288000),
  is_published boolean not null default false,
  uploaded_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table abacus.practice_videos enable row level security;
revoke all on abacus.practice_videos from anon, authenticated;
grant all on abacus.practice_videos to service_role;

create or replace function abacus.is_content_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, abacus
as $$
  select exists (
    select 1 from abacus.staff_roles sr
    where sr.user_id = auth.uid()
      and sr.role in ('super_admin','competition_admin')
      and sr.revoked_at is null
  );
$$;
revoke all on function abacus.is_content_admin() from public, anon;
grant usage on schema abacus to authenticated;
grant execute on function abacus.is_content_admin() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('abacus-learning-videos','abacus-learning-videos',false,524288000,
  array['video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "content admins upload learning videos" on storage.objects;
create policy "content admins upload learning videos"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'abacus-learning-videos'
  and abacus.is_content_admin()
  and (storage.foldername(name))[1] = 'learning-videos'
  and (storage.foldername(name))[2] = auth.uid()::text
);

drop policy if exists "content admins delete learning videos" on storage.objects;
create policy "content admins delete learning videos"
on storage.objects for delete to authenticated
using (
  bucket_id = 'abacus-learning-videos'
  and abacus.is_content_admin()
  and (storage.foldername(name))[1] = 'learning-videos'
  and (storage.foldername(name))[2] = auth.uid()::text
);
