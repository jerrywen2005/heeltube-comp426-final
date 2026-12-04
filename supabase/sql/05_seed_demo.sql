-- Demo content for the presentation (optional).
--
-- Accounts can't be created here: a profile must belong to a real Supabase
-- Auth user, and sign-up has to go through email confirmation. So first sign
-- up three @unc.edu demo accounts in the app, then put their usernames below.
-- Videos also need real files in Storage, so upload the clips in the app:
-- this script only builds the channels, memberships, badges, subscriptions,
-- and a playlist around them.
--
-- What it creates:
--   COMP 426 (class, @comp426): teacher_user owns it with the Teacher badge,
--     ta_user is a member with the TA badge.
--   UNC App Lab (club, @unc_app_lab): ta_user owns it, officer_user is a member
--     with the Officer badge.
--   Every demo user subscribes to both channels.
--   A "Lectures" playlist in COMP 426 holding the channel's videos, oldest
--     first. Run this again after uploading clips to fill it.
--
-- Safe to re-run.

do $$
declare
  -- Edit these three to match the demo accounts' usernames.
  teacher_user text := 'demo_teacher';
  ta_user      text := 'demo_ta';
  officer_user text := 'demo_officer';

  teacher_id uuid;
  ta_id      uuid;
  officer_id uuid;
  class_id   uuid;
  club_id    uuid;
  playlist   uuid;
begin
  select id into teacher_id from public.profiles where username = teacher_user;
  select id into ta_id      from public.profiles where username = ta_user;
  select id into officer_id from public.profiles where username = officer_user;
  if teacher_id is null or ta_id is null or officer_id is null then
    raise exception 'Sign up the demo accounts (%, %, %) in the app first', teacher_user, ta_user, officer_user;
  end if;

  -- Channels
  insert into public.channels (owner_id, type, org_kind, handle, name, description)
  values (teacher_id, 'org', 'class', 'comp426', 'COMP 426',
          'Modern Web Programming: lectures, demos, and assignment walkthroughs.')
  on conflict (handle) do nothing;
  select id into class_id from public.channels where handle = 'comp426';

  insert into public.channels (owner_id, type, org_kind, handle, name, description)
  values (ta_id, 'org', 'club', 'unc_app_lab', 'UNC App Lab',
          'Student club building apps for the UNC community.')
  on conflict (handle) do nothing;
  select id into club_id from public.channels where handle = 'unc_app_lab';

  -- Members and badges. Owners get a member row too, like POST /api/channels.
  insert into public.channel_members (channel_id, user_id, role, badge_id) values
    (class_id, teacher_id, 'owner',  (select id from public.badges where slug = 'teacher')),
    (class_id, ta_id,      'member', (select id from public.badges where slug = 'ta')),
    (club_id,  ta_id,      'owner',  null),
    (club_id,  officer_id, 'member', (select id from public.badges where slug = 'officer'))
  on conflict (channel_id, user_id) do update set
    role = excluded.role,
    badge_id = excluded.badge_id;

  -- Subscriptions, so the Subscriptions feed has something to show.
  insert into public.subscriptions (subscriber_id, channel_id)
  select u.id, c.id
  from (values (teacher_id), (ta_id), (officer_id)) as u(id)
  cross join (values (class_id), (club_id)) as c(id)
  on conflict do nothing;

  -- Playlist. Titles aren't unique, so look it up before creating it.
  select id into playlist from public.playlists
  where channel_id = class_id and title = 'Lectures';
  if playlist is null then
    insert into public.playlists (channel_id, created_by, title, description)
    values (class_id, teacher_id, 'Lectures', 'Every COMP 426 lecture, in order.')
    returning id into playlist;
  end if;

  -- Add any of the channel's videos not already in the playlist, after the
  -- ones that are.
  insert into public.playlist_videos (playlist_id, video_id, position)
  select playlist, v.id,
         coalesce((select max(position) from public.playlist_videos where playlist_id = playlist), -1)
           + row_number() over (order by v.created_at)
  from public.videos v
  where v.channel_id = class_id
    and not exists (
      select 1 from public.playlist_videos pv
      where pv.playlist_id = playlist and pv.video_id = v.id
    );
end;
$$;
