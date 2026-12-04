# Architecture

How HeelTube is put together and why. For the full schema and JSON shapes, see the submitted "Database Schema and API Documentation"; for endpoint → file mapping, see [api.md](api.md).

```
Browser                         Vercel (Next.js)                         Supabase
───────                         ────────────────                         ────────
pages + React Query ──fetch──▶  app/api/**/route.ts ──Drizzle/SQL──▶    Postgres (10 tables)
                                  ├ Zod input models                     Auth (email + password)
                                  ├ auth + permission checks
                                  └ serializers → JSON
uploadFile() ──signed URL from POST /api/uploads──────────────────────▶  Storage (4 public buckets)
<video src=public URL> ◀─────────────────────────────────────────────── Storage
```

## Decisions

**REST route handlers, Oriole structure.** The submitted API doc specifies HTTP endpoints, so the API is `app/api/**/route.ts` instead of A05's tRPC. Everything else keeps Oriole's layout (Drizzle schema + relations, Supabase SSR clients, `proxy.ts` session refresh, Zod models, server-component login gate) so the team works with patterns it already knows. React Query still handles caching and infinite scroll; it calls `fetch` instead of tRPC hooks.

**Permissions live in the API.** Drizzle connects with `DATABASE_URL` as the database owner, which bypasses Row Level Security. So the route handlers are the real gatekeepers, and every role rule lives in `server/auth/permissions.ts` where it can be reviewed in one place. RLS is still enabled so the public publishable key cannot read or write tables directly.

**Typed contract shared by both sides.** `server/models/responses.ts` defines the JSON shapes from the API doc. Route handlers return them; pages import them. A shape change breaks the build on both sides instead of failing silently at runtime.

**One error contract.** Handlers throw `ApiError` (or Zod throws) and `route()` turns it into `{ error }` with 400/401/403/404. The client's `apiFetch` turns that back into an `Error` whose message is user-readable.

**Channels.**
- Every user has exactly one *personal* channel, created by a database trigger at sign-up (`supabase/sql/01_signup_trigger.sql`) in the same transaction as the profile. A partial unique index enforces "one personal channel per owner".
- *Org* channels (club / class / organization) have members through `channel_members`. The owner gets a member row too (role `owner`), so listing members and badges needs no special cases.
- A personal channel's name and icon follow the profile (`PATCH /api/me` updates both).

**Badges belong to a membership, not a person.** `channel_members.badge_id` means "this person's badge in this channel". Videos and comments look up the author's badge in the content's channel, in one batched query per page. A class channel's owner gets Teacher at creation; owners grant TA (classes) or Officer (clubs, orgs), as allowed by `badges.allowed_in`.

**Uploads skip Vercel.** Vercel rejects request bodies over 4.5 MB. The browser asks `POST /api/uploads` for a signed URL under `<userId>/…`, uploads directly to Storage, then saves only the path. The API rejects any saved path outside the caller's folder. Files are capped at 50 MB (Supabase free plan). Buckets are public, so playback is a plain `<video src>` with no streaming library.

**UNC-only, checked twice.** `POST /api/auth/signup` rejects non-`@unc.edu` emails, and the sign-up trigger rejects them too, so calling Supabase Auth directly with the public key does not get around the rule. Email confirmation proves the address is real.

**Counts are computed, not stored.** Likes, subscribers, comments, and replies are counted from join tables with one `GROUP BY` per page (`server/queries/counts.ts`). Only `view_count` is stored, because views are anonymous.

**Search.** `videos.search_vector` is a generated `tsvector` with a GIN index, maintained by Postgres. `GET /api/search` should use `websearch_to_tsquery` against it for videos and `ILIKE` on channel names.

## Folder map

| Path | What lives there |
| --- | --- |
| `app/api/**/route.ts` | One file per endpoint path; exports `GET`/`POST`/`PATCH`/`DELETE` |
| `app/**/page.tsx` | Pages; protected ones call `requireUser()` then render a client component |
| `server/http.ts` | `route()`, `json()`, error helpers, body/query parsing |
| `server/auth/` | Who is calling (`subject.ts`) and what they may do (`permissions.ts`) |
| `server/models/` | Zod inputs and the shared response types |
| `server/queries/` | Row → JSON serializers and shared lookups (counts, badges) |
| `server/db/` | Drizzle schema, relations, client |
| `supabase/sql/` | SQL that Drizzle cannot express (trigger, seeds, RLS, storage policies) |
| `utils/api/` | Browser fetch client, React Query provider, shared hooks |
| `utils/supabase/` | Supabase clients, session proxy, upload helper, login gate |
| `components/` | Shared UI; `components/ui/` is shadcn |
