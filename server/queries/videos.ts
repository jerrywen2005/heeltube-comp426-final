/**
 * Every video list in the API (home feed, channel, subscriptions, search,
 * playlist) returns the same `Video` shape, so they all go through
 * `findVideos` / `toVideos` and only differ in their `where` and `orderBy`.
 */

import { db } from "@/server/db";
import type { videosTable } from "@/server/db/schema";
import { notFound } from "@/server/http";
import type { Video } from "@/server/models/responses";
import { badgeLookup } from "./badges";
import { toChannelRef, type ChannelRow } from "./channels";
import { toProfileSummary, type ProfileRow } from "./profiles";
import { publicUrl } from "./storage";

export type VideoRow = typeof videosTable.$inferSelect;
export type VideoWithRelations = VideoRow & { channel: ChannelRow; uploader: ProfileRow };

type FindManyArgs = NonNullable<Parameters<typeof db.query.videosTable.findMany>[0]>;

export async function toVideos(rows: VideoWithRelations[]): Promise<Video[]> {
  const badgeOf = await badgeLookup(
    rows.map((v) => ({ channelId: v.channelId, userId: v.uploaderId })),
  );
  return rows.map((v) => ({
    id: v.id,
    title: v.title,
    thumbnailUrl: publicUrl("thumbnails", v.thumbnailPath),
    durationSeconds: v.durationSeconds,
    viewCount: v.viewCount,
    createdAt: v.createdAt.toISOString(),
    channel: toChannelRef(v.channel),
    uploader: { ...toProfileSummary(v.uploader), badge: badgeOf(v.channelId, v.uploaderId) },
  }));
}

export async function findVideos(args: Pick<FindManyArgs, "where" | "orderBy" | "limit" | "offset">) {
  const rows = await db.query.videosTable.findMany({
    ...args,
    with: { channel: true, uploader: true },
  });
  return toVideos(rows);
}

export async function findVideoOrThrow(id: string) {
  const video = await db.query.videosTable.findFirst({
    where: { id },
    with: { channel: true, uploader: true },
  });
  if (!video) throw notFound("Video");
  return video;
}
