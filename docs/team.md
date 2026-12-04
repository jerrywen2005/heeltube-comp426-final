# Team and ownership

Each task below is one branch and one PR to `main` (several small commits per branch). A teammate reviews and merges on GitHub.

## Credits outside the codebase

- **Luke:** initial project plan (the A05-based plan of Nov 30) and the demo slideshow.
- **Daniel:** detailed planning: the submitted project description and the database schema and API documentation that this codebase implements.
- **Everyone:** recording the demo video.

## Jerry: architecture, API, core pages, deployment

Done: schema, API foundation, 38 of 40 endpoints, frontend foundation, login/sign-up, home, subscriptions feed, watch, channel (with member/badge management), upload.

Remaining:
- [ ] Review and merge teammates' PRs.
- [ ] Vercel: import the GitHub repo, add `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and send Luke the production URL for Supabase's auth settings.
- [ ] End-to-end check on the deployed site before recording the demo.

## Luke: Supabase, search, and slideshow

- [ ] **Project setup.** Create the Supabase project and share the three `.env` values privately (never commit them). Run `npm run db:push`, then the SQL in `supabase/sql/` in order (see `supabase/README.md`).
- [ ] **`feature/rls-policies`:** add `supabase/sql/03_rls.sql`. Enable RLS on all 10 tables and add `select` policies for `anon` and `authenticated` (the whole site is publicly readable). Add *no* insert/update/delete policies: every write goes through our API, which connects with `DATABASE_URL` and is not affected by RLS.
- [ ] **`feature/storage-setup`:** create public buckets `videos` (50 MB, `video/*`), `thumbnails`, `banners` (5 MB, `image/*`), `avatars` (2 MB, `image/*`). Add `supabase/sql/04_storage_policies.sql` so `authenticated` users can insert, update, and delete only objects whose first folder is their own id: `(storage.foldername(name))[1] = auth.uid()::text`. Uploads fail until this exists.
- [ ] **Auth settings (dashboard, no PR):** turn on "Confirm email"; set Site URL and redirect URLs (localhost and the Vercel URL from Jerry); change the "Confirm signup" template link to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`. The built-in mailer allows only a few emails per hour, so create demo accounts early.
- [ ] **`feature/search-api`:** `GET /api/search` and `GET /api/badges`, per the API doc. Search videos with `search_vector @@ websearch_to_tsquery('english', q)`, ordered by `ts_rank`, and search channels with `name ILIKE`. `subscribedOnly=true` requires login (`requireSubject`) and limits both to subscribed channels. Reuse `findVideos`/`toChannels` from `server/queries/`, `SearchQuery` from `server/models/inputs.ts`, and update `docs/api.md`.
- [ ] **Slideshow** for the demo presentation.
- [ ] **`feature/demo-seed`:** demo content through the app or `supabase/sql/05_seed_demo.sql`: a COMP 426 class channel with a TA, a club channel with an officer, a few 1–2 minute clips, and one playlist. Take the Supabase Schema Visualizer screenshot for the schema doc.

## Daniel: UI, remaining pages, polish

- [ ] **`feature/ui-theme`:** Carolina-blue theme in `styles/globals.css` (Carolina blue `#4B9CD3`, navy `#13294B`) for light and dark, plus logo, header styling, and favicon.
- [ ] **`feature/sidebar`:** YouTube-style left sidebar: Home, Subscriptions, subscribed channels (`GET /api/me/subscriptions`), your channels (`useMe().data.memberships`), and "Create channel". It collapses on mobile.
- [ ] **`feature/settings-and-channel-forms`:** `/settings/profile` (display name, bio, avatar via `uploadFile("avatars", file)` then `PATCH /api/me`); `/channels/new` (`POST /api/channels`, then go to `/c/<handle>`); an owner-only "Edit channel" on the channel page (name, description, avatar, banner via `PATCH /api/channels/[id]`).
- [ ] **`feature/playlist-pages`:** `/playlist/[id]` (`GET /api/playlists/[id]`, videos in order, play the next one); on the channel Playlists tab, let members create playlists and add or remove videos.
- [ ] **`feature/search-page`:** `/search?q=` with Videos / Channels results and a "Subscribed only" toggle, using Luke's endpoint (build against the API doc shape while it is in progress).
- [ ] **`feature/ui-polish`:** loading skeletons, empty states, mobile layout, video card hover styles, and on the watch page a "More from this channel" column (`GET /api/channels/[id]/videos`).

Use the existing hooks and components: `useMe`, `useVideoFeed`, `VideoGrid`, `BadgePill`, `UserAvatar`, `apiFetch`, and `uploadFile`. Don't add new API calls that bypass `apiFetch`.

## Everyone

- [ ] Record the 5–8 minute demo on the deployed site (all three of us).
