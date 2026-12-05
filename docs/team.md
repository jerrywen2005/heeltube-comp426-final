# Team and ownership

Each task below is one branch and one PR to `main` (several small commits per branch). A teammate reviews and merges on GitHub.

## Credits outside the codebase

- **Luke:** initial project plan (the A05-based plan of Nov 30) and the demo slideshow.
- **Daniel:** detailed planning: the submitted project description and the database schema and API documentation that this codebase implements.
- **Everyone:** recording the demo video.

## Jerry: architecture, API, pages, deployment

Done: schema, API foundation, 38 of 40 endpoints, frontend foundation, and every page except the visual polish: login/sign-up, home, subscriptions feed, watch (with playlist playback), channel (members, badges, playlists, owner editing), upload, search (#18), profile settings and create channel (#19), playlists (#20), sidebar (#22). Fixed the database connection limit that made the API fail in development (#21).

Remaining:
- [ ] Review and merge teammates' PRs.
- [ ] Vercel: import the GitHub repo, add `DATABASE_URL` (transaction pooler, port **6543**), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and send Luke the production URL for Supabase's auth settings.
- [ ] End-to-end check on the deployed site before recording the demo.

## Luke: Supabase, search, and slideshow

Done: Supabase project; `supabase/sql/03_rls.sql`, `04_storage_policies.sql` and `05_seed_demo.sql` (#13, #14, #16); `GET /api/search` and `GET /api/badges` (#15). The live project is in use, so **don't run `db:push` or the setup SQL against it** without telling the team. After any `db:push`, re-run `03_rls.sql` (see `supabase/README.md`).

- [ ] **Re-apply `03_rls.sql` on the live project.** On 2026-12-04, RLS was on but the tables had no "Public read" policies, most likely dropped by a later `db:push`. The app is unaffected (it reads through `DATABASE_URL`), but the live project should match the repo.
- [ ] **Auth settings (dashboard, no PR):** under Authentication → URL Configuration, set **Site URL** to the Vercel URL and add **Redirect URLs** `http://localhost:3000/**` and `https://<vercel-url>/**` (Supabase ignores a redirect that is not on this list and falls back to Site URL). Set the "Confirm signup" template link to `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email`, so each link opens on the site the user signed up from. Confirm "Confirm email" is on. The built-in mailer only sends a few emails per hour, so create demo accounts early.
- [ ] **Demo content:** sign up the demo accounts, upload a few 1–2 minute clips, and re-run `05_seed_demo.sql` so there are class and club channels, badges, and a playlist to show.
- [ ] **Schema screenshot** (Supabase Schema Visualizer) for the schema doc.
- [ ] **Slideshow** for the demo presentation.

## Daniel: look and feel

Every page and feature works; what is left is how it looks. Each bullet is about one small commit. Change styling and layout only: the data hooks, API calls, and permission logic are done.

- [ ] **`feature/ui-theme`** (`styles/globals.css`, `components/header.tsx`, `app/`)
  - Carolina-blue theme: set `--primary` to Carolina blue `#4B9CD3` and use navy `#13294B` for accents, in both the light and dark blocks.
  - Logo: replace the `Play` icon and "HeelTube" text in the header with a styled logo.
  - Favicon: add `app/icon.png` (Next.js picks it up automatically).
  - Header: sticky at the top with a bottom border; search box centered.
- [ ] **`feature/ui-polish`**
  - Sidebar (`components/sidebar.tsx`): make it sticky, and add a menu button in the header that opens it on mobile (it is hidden below `md` now).
  - Video cards (`components/video-card.tsx`): hover effect on the thumbnail.
  - Loading skeletons instead of the spinner in `components/video-grid.tsx`.
  - Empty states: an icon and friendlier text in `VideoGrid`, the playlist page, and the search page.
  - Watch page (`app/watch/[id]/page.tsx`): two columns on wide screens, with the playlist queue (`PlaylistQueue`) and a "More from this channel" list (`GET /api/channels/[id]/videos`) on the right.
  - Channel page: nicer banner and header layout on mobile.
  - Forms (settings, create channel, upload): consistent widths, spacing, and button placement.

Use the existing hooks and components: `useMe`, `useMyRole`, `useVideoFeed`, `usePlaylist`, `VideoGrid`, `BadgePill`, `UserAvatar`, `apiFetch`. Don't add new API calls that bypass `apiFetch`.

## Everyone

- [ ] Record the 5–8 minute demo on the deployed site (all three of us).
