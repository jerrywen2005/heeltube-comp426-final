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

Done: Supabase project; `supabase/sql/03_rls.sql`, `04_storage_policies.sql` and `05_seed_demo.sql` (#13, #14, #16); `GET /api/search` and `GET /api/badges` (#15). The live project is in use, so **don't run `db:push` or the setup SQL against it** without telling the team. After any `db:push`, re-run `03_rls.sql` (see `supabase/README.md`).

- [ ] **Re-apply `03_rls.sql` on the live project.** On 2026-12-04, RLS was on but the tables had no "Public read" policies, most likely dropped by a later `db:push`. The app is unaffected (it reads through `DATABASE_URL`), but the live project should match the repo.
- [ ] **Auth settings (dashboard, no PR):** confirm "Confirm email" is on; set Site URL and redirect URLs (localhost plus the Vercel URL from Jerry); set the "Confirm signup" template link to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`. The built-in mailer only sends a few emails per hour, so create demo accounts early.
- [ ] **Demo content:** sign up the demo accounts, upload a few 1–2 minute clips, and re-run `05_seed_demo.sql` to fill the playlist.
- [ ] **Schema screenshot** (Supabase Schema Visualizer) for the schema doc.
- [ ] **Slideshow** for the demo presentation.

## Daniel: UI, remaining pages, polish

- [ ] **`feature/ui-theme`:** Carolina-blue theme in `styles/globals.css` (Carolina blue `#4B9CD3`, navy `#13294B`) for light and dark, plus logo, header styling, and favicon.
- [ ] **`feature/sidebar`:** YouTube-style left sidebar: Home, Subscriptions, subscribed channels (`GET /api/me/subscriptions`), your channels (`useMe().data.memberships`), and "Create channel". It collapses on mobile.
- [ ] **`feature/settings-and-channel-forms`:** `/settings/profile` (display name, bio, avatar via `uploadFile("avatars", file)` then `PATCH /api/me`); `/channels/new` (`POST /api/channels`, then go to `/c/<handle>`); an owner-only "Edit channel" on the channel page (name, description, avatar, banner via `PATCH /api/channels/[id]`).
- [ ] **`feature/playlist-pages`:** `/playlist/[id]` (`GET /api/playlists/[id]`, videos in order, play the next one); on the channel Playlists tab, let members create playlists and add or remove videos.
- [ ] **`feature/search-page`:** `/search?q=` with Videos / Channels results and a "Subscribed only" toggle, using `GET /api/search` (done; shape in `docs/api.md`).
- [ ] **`feature/ui-polish`:** loading skeletons, empty states, mobile layout, video card hover styles, and on the watch page a "More from this channel" column (`GET /api/channels/[id]/videos`).

Use the existing hooks and components: `useMe`, `useVideoFeed`, `VideoGrid`, `BadgePill`, `UserAvatar`, `apiFetch`, and `uploadFile`. Don't add new API calls that bypass `apiFetch`.

## Everyone

- [ ] Record the 5–8 minute demo on the deployed site (all three of us).
