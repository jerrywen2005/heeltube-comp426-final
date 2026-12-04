/**
 * Drizzle relations (Relational Queries v2) for `db.query.*` lookups with
 * `with: { ... }`. These do not change the database; they only tell Drizzle
 * how the foreign keys in `schema.ts` connect the tables.
 *
 * Aliases are needed wherever two relations join the same pair of tables
 * (e.g. a profile both owns channels and is a member of channels).
 */

import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  profilesTable: {
    ownedChannels: r.many.channelsTable({
      from: r.profilesTable.id,
      to: r.channelsTable.ownerId,
      alias: "channel_owner",
    }),
    memberships: r.many.channelMembersTable({
      from: r.profilesTable.id,
      to: r.channelMembersTable.userId,
    }),
  },

  channelsTable: {
    owner: r.one.profilesTable({
      from: r.channelsTable.ownerId,
      to: r.profilesTable.id,
      optional: false,
      alias: "channel_owner",
    }),
    members: r.many.channelMembersTable({
      from: r.channelsTable.id,
      to: r.channelMembersTable.channelId,
    }),
    videos: r.many.videosTable({
      from: r.channelsTable.id,
      to: r.videosTable.channelId,
    }),
    playlists: r.many.playlistsTable({
      from: r.channelsTable.id,
      to: r.playlistsTable.channelId,
    }),
  },

  channelMembersTable: {
    channel: r.one.channelsTable({
      from: r.channelMembersTable.channelId,
      to: r.channelsTable.id,
      optional: false,
    }),
    user: r.one.profilesTable({
      from: r.channelMembersTable.userId,
      to: r.profilesTable.id,
      optional: false,
    }),
    badge: r.one.badgesTable({
      from: r.channelMembersTable.badgeId,
      to: r.badgesTable.id,
    }),
  },

  videosTable: {
    channel: r.one.channelsTable({
      from: r.videosTable.channelId,
      to: r.channelsTable.id,
      optional: false,
    }),
    uploader: r.one.profilesTable({
      from: r.videosTable.uploaderId,
      to: r.profilesTable.id,
      optional: false,
    }),
    likes: r.many.videoLikesTable({
      from: r.videosTable.id,
      to: r.videoLikesTable.videoId,
    }),
  },

  playlistsTable: {
    channel: r.one.channelsTable({
      from: r.playlistsTable.channelId,
      to: r.channelsTable.id,
      optional: false,
    }),
    items: r.many.playlistVideosTable({
      from: r.playlistsTable.id,
      to: r.playlistVideosTable.playlistId,
    }),
  },

  playlistVideosTable: {
    playlist: r.one.playlistsTable({
      from: r.playlistVideosTable.playlistId,
      to: r.playlistsTable.id,
      optional: false,
    }),
    video: r.one.videosTable({
      from: r.playlistVideosTable.videoId,
      to: r.videosTable.id,
      optional: false,
    }),
  },

  subscriptionsTable: {
    channel: r.one.channelsTable({
      from: r.subscriptionsTable.channelId,
      to: r.channelsTable.id,
      optional: false,
    }),
  },

  commentsTable: {
    author: r.one.profilesTable({
      from: r.commentsTable.authorId,
      to: r.profilesTable.id,
      optional: false,
    }),
  },
}));
