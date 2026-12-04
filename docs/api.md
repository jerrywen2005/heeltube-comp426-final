# API index

All 40 endpoints from the submitted API doc, where each one lives, and its status. Input/output shapes are in the API doc and in `server/models/` (`inputs.ts` for requests, `responses.ts` for responses).

Auth column: **No** = public · **Yes** = logged in (401 otherwise) · a role = also 403 without it.

| Endpoint | Auth | File (`app/api/...`) | Status |
| --- | --- | --- | --- |
| `POST /api/auth/signup` | No | `auth/signup/route.ts` | ✅ |
| `POST /api/auth/login` | No | `auth/login/route.ts` | ✅ |
| `POST /api/auth/logout` | Yes | `auth/logout/route.ts` | ✅ |
| `GET /api/me` | Yes | `me/route.ts` | ✅ |
| `PATCH /api/me` | Yes | `me/route.ts` | ✅ |
| `GET /api/users/[username]` | No | `users/[username]/route.ts` | ✅ |
| `POST /api/uploads` | Yes | `uploads/route.ts` | ✅ |
| `POST /api/channels` | Yes | `channels/route.ts` | ✅ |
| `GET /api/channels/[handle]` | No | `channels/[id]/route.ts` | ✅ |
| `PATCH /api/channels/[id]` | Owner | `channels/[id]/route.ts` | ✅ |
| `GET /api/channels/[id]/videos` | No | `channels/[id]/videos/route.ts` | ✅ |
| `GET /api/channels/[id]/members` | No | `channels/[id]/members/route.ts` | ✅ |
| `POST /api/channels/[id]/members` | Owner | `channels/[id]/members/route.ts` | ✅ |
| `PATCH /api/channels/[id]/members/[userId]` | Owner | `channels/[id]/members/[userId]/route.ts` | ✅ |
| `DELETE /api/channels/[id]/members/[userId]` | Owner or self | `channels/[id]/members/[userId]/route.ts` | ✅ |
| `GET /api/me/channels` | Yes | `me/channels/route.ts` | ✅ |
| `GET /api/videos` | No | `videos/route.ts` | ✅ |
| `GET /api/videos/[id]` | No | `videos/[id]/route.ts` | ✅ |
| `POST /api/videos` | Member | `videos/route.ts` | ✅ |
| `PATCH /api/videos/[id]` | Uploader or owner | `videos/[id]/route.ts` | ✅ |
| `DELETE /api/videos/[id]` | Uploader or owner | `videos/[id]/route.ts` | ✅ |
| `POST /api/videos/[id]/view` | No | `videos/[id]/view/route.ts` | ✅ |
| `POST /api/videos/[id]/like` | Yes | `videos/[id]/like/route.ts` | ✅ |
| `DELETE /api/videos/[id]/like` | Yes | `videos/[id]/like/route.ts` | ✅ |
| `GET /api/videos/[id]/comments` | No | `videos/[id]/comments/route.ts` | ✅ |
| `POST /api/videos/[id]/comments` | Yes | `videos/[id]/comments/route.ts` | ✅ |
| `DELETE /api/comments/[id]` | Author or owner | `comments/[id]/route.ts` | ✅ |
| `POST /api/channels/[id]/subscribe` | Yes | `channels/[id]/subscribe/route.ts` | ✅ |
| `DELETE /api/channels/[id]/subscribe` | Yes | `channels/[id]/subscribe/route.ts` | ✅ |
| `GET /api/me/subscriptions` | Yes | `me/subscriptions/route.ts` | ✅ |
| `GET /api/feed/subscriptions` | Yes | `feed/subscriptions/route.ts` | ✅ |
| `GET /api/channels/[id]/playlists` | No | `channels/[id]/playlists/route.ts` | ✅ |
| `GET /api/playlists/[id]` | No | `playlists/[id]/route.ts` | ✅ |
| `POST /api/playlists` | Member | `playlists/route.ts` | ✅ |
| `PATCH /api/playlists/[id]` | Member | `playlists/[id]/route.ts` | ✅ |
| `DELETE /api/playlists/[id]` | Member | `playlists/[id]/route.ts` | ✅ |
| `POST /api/playlists/[id]/videos` | Member | `playlists/[id]/videos/route.ts` | ✅ |
| `DELETE /api/playlists/[id]/videos/[videoId]` | Member | `playlists/[id]/videos/[videoId]/route.ts` | ✅ |
| `GET /api/search` | No (`subscribedOnly` needs login) | `search/route.ts` | ✅ |
| `GET /api/badges` | No | `badges/route.ts` | ✅ |

Also: `GET /auth/confirm` (`app/auth/confirm/route.ts`) is where the confirmation email's link lands. It is a page callback, not part of the API.

## Adding or changing an endpoint

1. Add or reuse a Zod model in `server/models/inputs.ts`.
2. Write the handler with `route()`, `readBody`/`readQuery`, `requireSubject()`/`getSubject()`, and the checks in `server/auth/permissions.ts`.
3. Return a shape from `server/models/responses.ts`, using the serializers in `server/queries/`.
4. Update this table and the team's API doc in the same PR.

## Search and badges

- `GET /api/search?q=&type=all|videos|channels&subscribedOnly=true|false&limit=&offset=` returns `SearchResults`: `{ videos: Video[], channels: Channel[] }`. A list the `type` filter leaves out is `[]`. Videos are ranked by full-text match (`websearch_to_tsquery` on `search_vector`); channels match `name` with `ILIKE`, A–Z. `subscribedOnly=true` without a login is a 401.
- `GET /api/badges` returns `{ badges: Badge[] }`.
