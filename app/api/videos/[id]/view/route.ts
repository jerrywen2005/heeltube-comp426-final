/**
 * POST /api/videos/[id]/view: adds one to the view count (public).
 *
 * Views are anonymous, so every watch-page load counts. A real site would
 * de-duplicate per viewer; that is out of scope for this project.
 */

import { eq, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { videosTable } from "@/server/db/schema";
import { json, notFound, parseId, route } from "@/server/http";

export const POST = route(async (_req, ctx: RouteContext<"/api/videos/[id]/view">) => {
  const id = parseId((await ctx.params).id, "Video");
  const [video] = await db
    .update(videosTable)
    .set({ viewCount: sql`${videosTable.viewCount} + 1` })
    .where(eq(videosTable.id, id))
    .returning({ viewCount: videosTable.viewCount });
  if (!video) throw notFound("Video");
  return json({ viewCount: video.viewCount });
});
