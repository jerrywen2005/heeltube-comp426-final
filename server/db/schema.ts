/**
 * HeelTube database schema: the 10 tables from the submitted
 * "Database Schema and API Documentation". Column names and types match that
 * doc exactly, so do not rename anything without updating the doc too.
 *
 * Push to Supabase with `npm run db:push` (drizzle-kit push). Things Drizzle
 * cannot express (the sign-up trigger, the badge rows, RLS policies) live in
 * `supabase/` as SQL.
 *
 * Design notes:
 * - A profile is 1:1 with a Supabase Auth user (same id).
 * - Every profile owns exactly one `personal` channel (partial unique index).
 *   Org channels (club / class / organization) have many members through
 *   `channel_members`; a member's badge lives on that membership row, so a
 *   badge is always scoped to one channel.
 * - Counts (likes, subscribers, comments) are never stored; they are counted
 *   from the join tables. Only `view_count` is stored, since views are
 *   anonymous.
 */

import { sql, type SQL } from "drizzle-orm";
import {
  type AnyPgColumn,
  check,
  customType,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";

// Every timestamp is stored as timestamptz and read back as a JS Date.
const timestamptz = (name: string) =>
  timestamp(name, { withTimezone: true }).notNull().defaultNow();

/** Postgres `tsvector`, which Drizzle has no built-in column for. */
const tsvector = customType<{ data: string }>({
  dataType: () => "tsvector",
});

export const channelTypeEnum = pgEnum("channel_type", ["personal", "org"]);
export const orgKindEnum = pgEnum("org_kind", [
  "club",
  "class",
  "organization",
]);
export const memberRoleEnum = pgEnum("member_role", ["owner", "member"]);

/** Table 1: one row per user, created by the sign-up trigger. */
export const profilesTable = pgTable("profiles", {
  id: uuid("id")
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  username: text("username").notNull().unique(),
  displayName: text("display_name").notNull(),
  avatarPath: text("avatar_path"),
  bio: text("bio"),
  createdAt: timestamptz("created_at"),
});

/** Table 2: personal and org channels. */
export const channelsTable = pgTable(
  "channels",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => profilesTable.id, { onDelete: "cascade" }),
    type: channelTypeEnum("type").notNull(),
    orgKind: orgKindEnum("org_kind"),
    handle: text("handle").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    avatarPath: text("avatar_path"),
    bannerPath: text("banner_path"),
    createdAt: timestamptz("created_at"),
  },
  (t) => [
    // The one-to-one between a profile and its personal channel.
    uniqueIndex("channels_one_personal_per_owner")
      .on(t.ownerId)
      .where(sql`${t.type} = 'personal'`),
    check(
      "channels_org_kind_matches_type",
      sql`(${t.type} = 'personal' AND ${t.orgKind} IS NULL) OR (${t.type} = 'org' AND ${t.orgKind} IS NOT NULL)`,
    ),
  ],
);

/** Table 3: badge types (teacher, ta, officer), seeded by SQL. */
export const badgesTable = pgTable("badges", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  slug: text("slug").notNull().unique(),
  label: text("label").notNull(),
  color: text("color").notNull(),
  allowedIn: orgKindEnum("allowed_in").array().notNull(),
});

/** Table 4: users ↔ org channels (many-to-many), with a per-channel badge. */
export const channelMembersTable = pgTable(
  "channel_members",
  {
    channelId: uuid("channel_id")
      .notNull()
      .references(() => channelsTable.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profilesTable.id, { onDelete: "cascade" }),
    role: memberRoleEnum("role").notNull().default("member"),
    badgeId: integer("badge_id").references(() => badgesTable.id, {
      onDelete: "set null",
    }),
    joinedAt: timestamptz("joined_at"),
  },
  (t) => [primaryKey({ columns: [t.channelId, t.userId] })],
);

/** Table 5: video metadata. The files themselves live in Storage. */
export const videosTable = pgTable(
  "videos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    channelId: uuid("channel_id")
      .notNull()
      .references(() => channelsTable.id, { onDelete: "cascade" }),
    uploaderId: uuid("uploader_id")
      .notNull()
      .references(() => profilesTable.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    videoPath: text("video_path").notNull(),
    thumbnailPath: text("thumbnail_path"),
    durationSeconds: integer("duration_seconds"),
    viewCount: integer("view_count").notNull().default(0),
    // Kept up to date by Postgres, so search never has to rebuild it.
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      (): SQL =>
        sql`to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, ''))`,
    ),
    createdAt: timestamptz("created_at"),
  },
  (t) => [
    index("videos_search_vector_idx").using("gin", t.searchVector),
    index("videos_channel_created_idx").on(t.channelId, t.createdAt),
  ],
);

/** Table 6: playlists belong to one channel. */
export const playlistsTable = pgTable("playlists", {
  id: uuid("id").primaryKey().defaultRandom(),
  channelId: uuid("channel_id")
    .notNull()
    .references(() => channelsTable.id, { onDelete: "cascade" }),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => profilesTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  createdAt: timestamptz("created_at"),
});

/** Table 7: playlists ↔ videos (many-to-many), ordered by `position`. */
export const playlistVideosTable = pgTable(
  "playlist_videos",
  {
    playlistId: uuid("playlist_id")
      .notNull()
      .references(() => playlistsTable.id, { onDelete: "cascade" }),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    addedAt: timestamptz("added_at"),
  },
  (t) => [primaryKey({ columns: [t.playlistId, t.videoId] })],
);

/** Table 8: users ↔ channels they subscribe to (many-to-many). */
export const subscriptionsTable = pgTable(
  "subscriptions",
  {
    subscriberId: uuid("subscriber_id")
      .notNull()
      .references(() => profilesTable.id, { onDelete: "cascade" }),
    channelId: uuid("channel_id")
      .notNull()
      .references(() => channelsTable.id, { onDelete: "cascade" }),
    createdAt: timestamptz("created_at"),
  },
  (t) => [primaryKey({ columns: [t.subscriberId, t.channelId] })],
);

/** Table 9: users ↔ videos they liked (many-to-many). */
export const videoLikesTable = pgTable(
  "video_likes",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profilesTable.id, { onDelete: "cascade" }),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    createdAt: timestamptz("created_at"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.videoId] })],
);

/** Table 10: comments; `parent_id` makes a reply (one level deep in the UI). */
export const commentsTable = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => profilesTable.id, { onDelete: "cascade" }),
    // Self-reference needs an explicit return type to avoid a circular type.
    parentId: uuid("parent_id").references((): AnyPgColumn => commentsTable.id, {
      onDelete: "cascade",
    }),
    body: text("body").notNull(),
    createdAt: timestamptz("created_at"),
  },
  (t) => [index("comments_video_idx").on(t.videoId, t.createdAt)],
);
