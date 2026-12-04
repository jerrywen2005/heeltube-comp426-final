/**
 * GET    /api/videos/[id]: watch page data (public; viewer-specific flags are false when logged out).
 * PATCH  /api/videos/[id]: edit title, description, or thumbnail (uploader or channel owner).
 * DELETE /api/videos/[id]: delete the video and its files (uploader or channel owner).
 */

import { and, eq } from "drizzle-orm";
import { requireCreatorOrOwner, requireOwnUpload } from "@/server/auth/permissions";
import { getSubject, requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import {
  commentsTable,
  subscriptionsTable,
  videoLikesTable,
  videosTable,
} from "@/server/db/schema";
import { json, parseId, readBody, route } from "@/server/http";
import { UpdateVideoInput } from "@/server/models/inputs";
import type { VideoDetail } from "@/server/models/responses";
import { publicUrl } from "@/server/queries/storage";
import { findVideoOrThrow, findVideos, toVideos } from "@/server/queries/videos";
import { createSupabaseServerClient } from "@/utils/supabase/clients/server";

type Ctx = RouteContext<"/api/videos/[id]">;

const loadVideo = async (ctx: Ctx) =>
  findVideoOrThrow(parseId((await ctx.params).id, "Video"));

export const GET = route(async (_req, ctx: Ctx) => {
  const video = await loadVideo(ctx);
  const subject = await getSubject();

  const [[base], likeCount, commentCount, liked, subscribed] = await Promise.all([
    toVideos([video]),
    db.$count(videoLikesTable, eq(videoLikesTable.videoId, video.id)),
    db.$count(commentsTable, eq(commentsTable.videoId, video.id)),
    subject
      ? db.$count(
          videoLikesTable,
          and(eq(videoLikesTable.videoId, video.id), eq(videoLikesTable.userId, subject.id)),
        )
      : 0,
    subject
      ? db.$count(
          subscriptionsTable,
          and(
            eq(subscriptionsTable.channelId, video.channelId),
            eq(subscriptionsTable.subscriberId, subject.id),
          ),
        )
      : 0,
  ]);

  const detail: VideoDetail = {
    ...base,
    description: video.description,
    videoUrl: publicUrl("videos", video.videoPath),
    likeCount,
    commentCount,
    likedByMe: liked > 0,
    subscribedToChannel: subscribed > 0,
  };
  return json({ video: detail });
});

export const PATCH = route(async (req, ctx: Ctx) => {
  const subject = await requireSubject();
  const video = await loadVideo(ctx);
  requireCreatorOrOwner(video.channel, video.uploaderId, subject);

  const input = await readBody(req, UpdateVideoInput);
  requireOwnUpload(subject, input.thumbnailPath);

  await db.update(videosTable).set(input).where(eq(videosTable.id, video.id));
  const [updated] = await findVideos({ where: { id: video.id } });
  return json({ video: updated });
});

export const DELETE = route(async (_req, ctx: Ctx) => {
  const subject = await requireSubject();
  const video = await loadVideo(ctx);
  requireCreatorOrOwner(video.channel, video.uploaderId, subject);

  // Comments, likes, and playlist entries go with it (on delete cascade).
  await db.delete(videosTable).where(eq(videosTable.id, video.id));

  // Storage policies only let users delete files in their own folder, so
  // when a channel owner removes someone else's video the files stay behind.
  // That is harmless (nothing references them) and avoids a service-role key.
  const supabase = await createSupabaseServerClient();
  await supabase.storage.from("videos").remove([video.videoPath]);
  if (video.thumbnailPath) {
    await supabase.storage.from("thumbnails").remove([video.thumbnailPath]);
  }

  return json({ success: true });
});
