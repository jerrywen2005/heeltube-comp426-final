/**
 * GET  /api/videos/[id]/comments: top-level comments, or one comment's replies with ?parentId=.
 * POST /api/videos/[id]/comments: post a comment or a reply.
 *
 * Replies are one level deep (a reply cannot be replied to), which keeps the
 * UI a simple "View replies" toggle like YouTube's.
 */

import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { commentsTable } from "@/server/db/schema";
import { badRequest, json, parseId, readBody, readQuery, route } from "@/server/http";
import { CommentsQuery, CreateCommentInput } from "@/server/models/inputs";
import { toComments } from "@/server/queries/comments";
import { findVideoOrThrow } from "@/server/queries/videos";

type Ctx = RouteContext<"/api/videos/[id]/comments">;

export const GET = route(async (req, ctx: Ctx) => {
  const video = await findVideoOrThrow(parseId((await ctx.params).id, "Video"));
  const { parentId, limit, offset } = readQuery(req, CommentsQuery);

  const rows = await db.query.commentsTable.findMany({
    where: parentId
      ? { videoId: video.id, parentId }
      : { videoId: video.id, parentId: { isNull: true } },
    with: { author: true },
    // Newest discussion first; replies read top-to-bottom as a conversation.
    orderBy: { createdAt: parentId ? "asc" : "desc" },
    limit,
    offset,
  });
  return json({ comments: await toComments(rows, video.channelId) });
});

export const POST = route(async (req, ctx: Ctx) => {
  const subject = await requireSubject();
  const video = await findVideoOrThrow(parseId((await ctx.params).id, "Video"));
  const input = await readBody(req, CreateCommentInput);

  if (input.parentId) {
    const parent = await db.query.commentsTable.findFirst({
      where: { id: input.parentId, videoId: video.id },
    });
    if (!parent) throw badRequest("The comment you are replying to does not exist.");
    if (parent.parentId) throw badRequest("Replies cannot be replied to.");
  }

  const [created] = await db
    .insert(commentsTable)
    .values({ videoId: video.id, authorId: subject.id, ...input })
    .returning({ id: commentsTable.id });

  const row = await db.query.commentsTable.findFirst({
    where: { id: created.id },
    with: { author: true },
  });
  const [comment] = await toComments([row!], video.channelId);
  return json({ comment }, 201);
});
