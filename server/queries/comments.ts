/**
 * Comments show the author's badge *in the video's channel*, so a TA's
 * answer under a COMP 426 video is marked as official.
 */

import { commentsTable } from "@/server/db/schema";
import type { Comment } from "@/server/models/responses";
import { badgeLookup } from "./badges";
import { countBy } from "./counts";
import { toProfileSummary, type ProfileRow } from "./profiles";

type CommentRow = typeof commentsTable.$inferSelect & { author: ProfileRow };

export async function toComments(rows: CommentRow[], channelId: string): Promise<Comment[]> {
  const [badgeOf, replyCount] = await Promise.all([
    badgeLookup(rows.map((c) => ({ channelId, userId: c.authorId }))),
    countBy(commentsTable, commentsTable.parentId, rows.map((c) => c.id)),
  ]);
  return rows.map((c) => ({
    id: c.id,
    body: c.body,
    createdAt: c.createdAt.toISOString(),
    parentId: c.parentId,
    author: { ...toProfileSummary(c.author), badge: badgeOf(channelId, c.authorId) },
    replyCount: replyCount(c.id),
  }));
}
