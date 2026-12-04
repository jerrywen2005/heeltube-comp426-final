-- Row Level Security for all 10 tables.
--
-- Our API connects with DATABASE_URL as the table owner, which bypasses RLS,
-- so the route handlers (server/auth/permissions.ts) are the real gatekeepers.
-- RLS is here for the *public* publishable key: anyone can use it to call the
-- Supabase REST API directly, and without RLS they could edit any table.
--
-- The whole site is readable logged out, so each table gets one select policy
-- for anon and authenticated. There are deliberately no insert / update /
-- delete policies: with RLS on and no policy, Postgres denies those writes to
-- both roles, so every write has to go through our API.
--
-- The sign-up trigger (01_signup_trigger.sql) still works: it is
-- `security definer`, so it runs as the table owner and skips RLS.
--
-- Safe to re-run. Re-run it after every `npm run db:push` too: the Drizzle
-- schema declares no policies, so a push may drop these and turn RLS off.

alter table public.profiles enable row level security;
drop policy if exists "Public read" on public.profiles;
create policy "Public read" on public.profiles
  for select to anon, authenticated using (true);

alter table public.channels enable row level security;
drop policy if exists "Public read" on public.channels;
create policy "Public read" on public.channels
  for select to anon, authenticated using (true);

alter table public.badges enable row level security;
drop policy if exists "Public read" on public.badges;
create policy "Public read" on public.badges
  for select to anon, authenticated using (true);

alter table public.channel_members enable row level security;
drop policy if exists "Public read" on public.channel_members;
create policy "Public read" on public.channel_members
  for select to anon, authenticated using (true);

alter table public.videos enable row level security;
drop policy if exists "Public read" on public.videos;
create policy "Public read" on public.videos
  for select to anon, authenticated using (true);

alter table public.playlists enable row level security;
drop policy if exists "Public read" on public.playlists;
create policy "Public read" on public.playlists
  for select to anon, authenticated using (true);

alter table public.playlist_videos enable row level security;
drop policy if exists "Public read" on public.playlist_videos;
create policy "Public read" on public.playlist_videos
  for select to anon, authenticated using (true);

alter table public.subscriptions enable row level security;
drop policy if exists "Public read" on public.subscriptions;
create policy "Public read" on public.subscriptions
  for select to anon, authenticated using (true);

alter table public.video_likes enable row level security;
drop policy if exists "Public read" on public.video_likes;
create policy "Public read" on public.video_likes
  for select to anon, authenticated using (true);

alter table public.comments enable row level security;
drop policy if exists "Public read" on public.comments;
create policy "Public read" on public.comments
  for select to anon, authenticated using (true);
