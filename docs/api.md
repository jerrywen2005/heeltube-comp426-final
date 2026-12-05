# API index

All 40 endpoints from the team's API doc: where each one lives, its status, and (below the table) its exact request and response shapes. Validation rules are in `server/models/inputs.ts`; the named objects (`Video`, `Channel`, …) are defined in `server/models/responses.ts`.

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

## Request and response shapes

Conventions: request bodies are JSON. List endpoints take `?limit=` (1–50, default 20) and `?offset=` (default 0). Errors are `{ error: string }` with 400, 401, 403 or 404. Dates are ISO strings, and file fields are full public URLs. Each `*Path` input is a Storage path returned by `uploadFile()` and must be in the caller's own folder.

**Auth and profiles**
- `POST /api/auth/signup` `{ email, password, username, displayName }` → `201 { userId, message }`. The email must end in `@unc.edu`, the password needs 8+ characters, and the username is 3–30 characters of `a-z 0-9 _`.
- `POST /api/auth/login` `{ email, password }` → `{ user: ProfileSummary }`
- `POST /api/auth/logout` → `{ success: true }`
- `GET /api/me` → `{ profile: ProfileWithBio, personalChannel: Channel, memberships: Membership[] }`
- `PATCH /api/me` `{ displayName?, bio?, avatarPath? }` → `{ profile: ProfileWithBio }`. Also renames and re-icons the personal channel.
- `GET /api/users/[username]` → `{ profile: ProfileWithBio, personalChannel: Channel, badges: { badge: Badge, channel: { handle, name } }[], roles: ProfileRole[] }`. `roles` lists every org channel where the user is the owner or holds a badge (`{ channel: ChannelRef, role, badge }`); the channel page shows it as "Badges & roles".
- `POST /api/uploads` `{ bucket: "videos" | "thumbnails" | "avatars" | "banners", fileName, contentType, sizeBytes }` → `{ path, signedUrl, token }`. Call `uploadFile(bucket, file)` from `utils/supabase/storage.ts` instead of using this directly.

**Channels and members**
- `POST /api/channels` `{ name, handle, orgKind: "club" | "class" | "organization", description? }` → `201 { channel: Channel }`
- `GET /api/channels/[handle]` → `{ channel: Channel, owner: ProfileSummary, isSubscribed: boolean, myRole: "owner" | "member" | null }`
- `PATCH /api/channels/[id]` `{ name?, description?, avatarPath?, bannerPath? }` → `{ channel: Channel }`
- `GET /api/channels/[id]/videos` `?sort=newest|popular&limit&offset` → `{ videos: Video[] }`
- `GET /api/channels/[id]/members` → `{ members: Member[] }`
- `POST /api/channels/[id]/members` `{ username }` → `201 { member: Member }`
- `PATCH /api/channels/[id]/members/[userId]` `{ badge: "ta" | "officer" | null }` → `{ member: Member }`
- `DELETE /api/channels/[id]/members/[userId]` → `{ success: true }`
- `GET /api/me/channels` → `{ channels: Channel[] }` (personal channel first)

**Videos, likes, comments**
- `GET /api/videos` `?limit&offset` → `{ videos: Video[] }`
- `GET /api/videos/[id]` → `{ video: VideoDetail }`
- `POST /api/videos` `{ channelId, title, description?, videoPath, thumbnailPath?, durationSeconds? }` → `201 { video: Video }`
- `PATCH /api/videos/[id]` `{ title?, description?, thumbnailPath? }` → `{ video: Video }`
- `DELETE /api/videos/[id]` → `{ success: true }`
- `POST /api/videos/[id]/view` → `{ viewCount }`
- `POST` / `DELETE /api/videos/[id]/like` → `{ liked, likeCount }`
- `GET /api/videos/[id]/comments` `?parentId&limit&offset` → `{ comments: Comment[] }`. Without `parentId` you get top-level comments, newest first; with it, that comment's replies, oldest first.
- `POST /api/videos/[id]/comments` `{ body, parentId? }` → `201 { comment: Comment }`
- `DELETE /api/comments/[id]` → `{ success: true }`

**Subscriptions**
- `POST` / `DELETE /api/channels/[id]/subscribe` → `{ subscribed, subscriberCount }`
- `GET /api/me/subscriptions` → `{ channels: Channel[] }`
- `GET /api/feed/subscriptions` `?limit&offset` → `{ videos: Video[] }`

**Playlists**
- `GET /api/channels/[id]/playlists` → `{ playlists: Playlist[] }`
- `GET /api/playlists/[id]` → `{ playlist: Playlist, channel: Channel, videos: { video: Video, position: number }[] }`
- `POST /api/playlists` `{ channelId, title, description? }` → `201 { playlist: Playlist }`
- `PATCH /api/playlists/[id]` `{ title?, description? }` → `{ playlist: Playlist }`
- `DELETE /api/playlists/[id]` → `{ success: true }`
- `POST /api/playlists/[id]/videos` `{ videoId, position? }` → `201 { success: true, position }`. The video must belong to the playlist's channel.
- `DELETE /api/playlists/[id]/videos/[videoId]` → `{ success: true }`

**Search and badges**
- `GET /api/search` `?q=<1–100 chars>&type=all|videos|channels&subscribedOnly=true|false&limit&offset` → `SearchResults` = `{ videos: Video[], channels: Channel[] }`
  - A list that `type` leaves out comes back as `[]`.
  - Videos are ranked by full-text match (`websearch_to_tsquery` on `search_vector`); channels match `name` with `ILIKE`, sorted A–Z.
  - `subscribedOnly=true` without login → 401.
- `GET /api/badges` → `{ badges: Badge[] }`. The submitted doc also listed `allowedIn`; the endpoint omits it because no page needs it.

## Adding or changing an endpoint

1. Add or reuse a Zod model in `server/models/inputs.ts`.
2. Write the handler with `route()`, `readBody`/`readQuery`, `requireSubject()`/`getSubject()`, and the checks in `server/auth/permissions.ts`.
3. Return a shape from `server/models/responses.ts`, using the serializers in `server/queries/`.
4. Update this table and the team's API doc in the same PR.
