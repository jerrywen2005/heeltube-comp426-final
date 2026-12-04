/** DELETE /api/comments/[id]: the comment's author or the video's channel owner removes it (and its replies). */

import { eq } from "drizzle-orm";
import { requireCreatorOrOwner } from "@/server/auth/permissions";
import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { commentsTable } from "@/server/db/schema";
import { json, notFound, parseId, route } from "@/server/http";
import { findVideoOrThrow } from "@/server/queries/videos";

export const DELETE = route(async (_req, ctx: RouteContext<"/api/comments/[id]">) => {
  const subject = await requireSubject();
  const id = parseId((await ctx.params).id, "Comment");
  const comment = await db.query.commentsTable.findFirst({ where: { id } });
  if (!comment) throw notFound("Comment");

  const video = await findVideoOrThrow(comment.videoId);
  requireCreatorOrOwner(video.channel, comment.authorId, subject);

  await db.delete(commentsTable).where(eq(commentsTable.id, id));
  return json({ success: true });
});
