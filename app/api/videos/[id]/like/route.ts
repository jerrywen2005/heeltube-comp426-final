/**
 * POST   /api/videos/[id]/like: like a video.
 * DELETE /api/videos/[id]/like: remove the like.
 *
 * Both are idempotent and return the fresh like count.
 */

import { and, eq } from "drizzle-orm";
import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { videoLikesTable } from "@/server/db/schema";
import { json, parseId, route } from "@/server/http";
import { findVideoOrThrow } from "@/server/queries/videos";

type Ctx = RouteContext<"/api/videos/[id]/like">;

const likeCount = (videoId: string) =>
  db.$count(videoLikesTable, eq(videoLikesTable.videoId, videoId));

export const POST = route(async (_req, ctx: Ctx) => {
  const subject = await requireSubject();
  const video = await findVideoOrThrow(parseId((await ctx.params).id, "Video"));
  await db
    .insert(videoLikesTable)
    .values({ userId: subject.id, videoId: video.id })
    .onConflictDoNothing();
  return json({ liked: true, likeCount: await likeCount(video.id) });
});

export const DELETE = route(async (_req, ctx: Ctx) => {
  const subject = await requireSubject();
  const video = await findVideoOrThrow(parseId((await ctx.params).id, "Video"));
  await db
    .delete(videoLikesTable)
    .where(and(eq(videoLikesTable.userId, subject.id), eq(videoLikesTable.videoId, video.id)));
  return json({ liked: false, likeCount: await likeCount(video.id) });
});
