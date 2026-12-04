/**
 * GET  /api/videos: home feed, newest first (public).
 * POST /api/videos: save a video's details after its file was uploaded.
 *
 * Upload is two steps (see POST /api/uploads): the browser puts the file in
 * Storage first, then calls this with the resulting path. Only members of
 * the target channel may post to it.
 */

import { requireChannelMember, requireOwnUpload } from "@/server/auth/permissions";
import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { videosTable } from "@/server/db/schema";
import { json, readBody, readQuery, route } from "@/server/http";
import { CreateVideoInput, Pagination } from "@/server/models/inputs";
import { findChannelOrThrow } from "@/server/queries/channels";
import { findVideos } from "@/server/queries/videos";

export const GET = route(async (req) => {
  const { limit, offset } = readQuery(req, Pagination);
  const videos = await findVideos({ orderBy: { createdAt: "desc" }, limit, offset });
  return json({ videos });
});

export const POST = route(async (req) => {
  const subject = await requireSubject();
  const input = await readBody(req, CreateVideoInput);

  const channel = await findChannelOrThrow(input.channelId);
  await requireChannelMember(channel, subject);
  requireOwnUpload(subject, input.videoPath);
  requireOwnUpload(subject, input.thumbnailPath);

  const [created] = await db
    .insert(videosTable)
    .values({ ...input, uploaderId: subject.id })
    .returning({ id: videosTable.id });

  const [video] = await findVideos({ where: { id: created.id } });
  return json({ video }, 201);
});
