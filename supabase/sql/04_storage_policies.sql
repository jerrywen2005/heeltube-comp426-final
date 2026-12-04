-- Storage buckets and who may write to them.
--
-- The browser uploads straight to Storage (Vercel rejects bodies over
-- 4.5 MB), so these policies are what stop one user from overwriting or
-- deleting another user's files. Every path starts with the uploader's id
-- (POST /api/uploads builds it), and each policy checks that first folder
-- against the logged-in user.
--
-- The buckets are public, so anyone can *watch* a video through its public
-- URL without a select policy; the select policy below only covers listing
-- and the Storage API, which upserts use.
--
-- The size limits match MAX_VIDEO_BYTES / MAX_IMAGE_BYTES in
-- server/models/inputs.ts, so the browser's "too big" check and Storage agree.
-- Only common formats are allowed, so a file every browser can show is the
-- only kind that gets stored.
--
-- Safe to re-run.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('videos',     'videos',     true, 52428800, '{video/mp4,video/webm,video/quicktime}'),
  ('thumbnails', 'thumbnails', true, 5242880,  '{image/jpeg,image/png,image/webp}'),
  ('avatars',    'avatars',    true, 5242880,  '{image/jpeg,image/png,image/webp}'),
  ('banners',    'banners',    true, 5242880,  '{image/jpeg,image/png,image/webp}')
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- `(select auth.uid())` instead of `auth.uid()` lets Postgres compute the id
-- once per query instead of once per row.

drop policy if exists "storage: upload to own folder" on storage.objects;
create policy "storage: upload to own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = any (array['videos', 'thumbnails', 'avatars', 'banners'])
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "storage: read own files" on storage.objects;
create policy "storage: read own files" on storage.objects
  for select to authenticated
  using (
    bucket_id = any (array['videos', 'thumbnails', 'avatars', 'banners'])
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "storage: replace own files" on storage.objects;
create policy "storage: replace own files" on storage.objects
  for update to authenticated
  using (
    bucket_id = any (array['videos', 'thumbnails', 'avatars', 'banners'])
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "storage: delete own files" on storage.objects;
create policy "storage: delete own files" on storage.objects
  for delete to authenticated
  using (
    bucket_id = any (array['videos', 'thumbnails', 'avatars', 'banners'])
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
