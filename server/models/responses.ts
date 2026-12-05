/**
 * The "Shared JSON objects" from the API doc, as TypeScript types. The API
 * returns exactly these shapes and the frontend imports them, so a change
 * here shows up as a type error on both sides. Update the API doc when you
 * change one.
 *
 * Dates are ISO 8601 strings and file fields are full public URLs.
 */

export type BadgeSlug = "teacher" | "ta" | "officer";
export type ChannelType = "personal" | "org";
export type OrgKind = "club" | "class" | "organization";
export type MemberRole = "owner" | "member";

export type ProfileSummary = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
};

export type ProfileWithBio = ProfileSummary & { bio: string | null };

export type Badge = { slug: BadgeSlug; label: string; color: string };

export type Channel = {
  id: string;
  handle: string;
  name: string;
  type: ChannelType;
  orgKind: OrgKind | null;
  description: string | null;
  avatarUrl: string | null;
  bannerUrl: string | null;
  subscriberCount: number;
  videoCount: number;
};

export type Member = {
  user: ProfileSummary;
  role: MemberRole;
  badge: Badge | null;
  joinedAt: string;
};

/** A person shown next to content, with their badge in that content's channel. */
export type BadgedProfile = ProfileSummary & { badge: Badge | null };

export type ChannelRef = Pick<
  Channel,
  "id" | "handle" | "name" | "avatarUrl" | "type" | "orgKind"
>;

export type Video = {
  id: string;
  title: string;
  thumbnailUrl: string | null;
  durationSeconds: number | null;
  viewCount: number;
  createdAt: string;
  channel: ChannelRef;
  uploader: BadgedProfile;
};

export type VideoDetail = Video & {
  description: string | null;
  videoUrl: string;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  subscribedToChannel: boolean;
};

export type Comment = {
  id: string;
  body: string;
  createdAt: string;
  parentId: string | null;
  author: BadgedProfile;
  replyCount: number;
};

export type Playlist = {
  id: string;
  channelId: string;
  title: string;
  description: string | null;
  videoCount: number;
  thumbnailUrl: string | null;
};

export type Membership = { channel: Channel; role: MemberRole; badge: Badge | null };

/**
 * An org channel where a person is the owner or holds a badge. Owners are
 * included even without a badge (a club owner has none), so a profile can
 * show "Owner of UNC Video Club" next to "Teacher in COMP 426".
 */
export type ProfileRole = { channel: ChannelRef; role: MemberRole; badge: Badge | null };

/** GET /api/users/[username]. */
export type UserProfile = {
  profile: ProfileWithBio;
  personalChannel: Channel;
  badges: { badge: Badge; channel: { handle: string; name: string } }[];
  roles: ProfileRole[];
};

/** GET /api/search. A list the `type` filter leaves out comes back empty. */
export type SearchResults = { videos: Video[]; channels: Channel[] };

export type ApiErrorBody = { error: string };
