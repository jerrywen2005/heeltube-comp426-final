/** DELETE /api/playlists/[id]/videos/[videoId]: remove a video from a playlist (channel member). */

import { and, eq } from "drizzle-orm";
import { requireChannelMember } from "@/server/auth/permissions";
import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { playlistVideosTable } from "@/server/db/schema";
import { json, parseId, route } from "@/server/http";
import { findPlaylistOrThrow } from "@/server/queries/playlists";

export const DELETE = route(
  async (_req, ctx: RouteContext<"/api/playlists/[id]/videos/[videoId]">) => {
    const { id, videoId } = await ctx.params;
    const subject = await requireSubject();
    const playlist = await findPlaylistOrThrow(parseId(id, "Playlist"));
    await requireChannelMember(playlist.channel, subject);

    // Gaps left in `position` are fine: order is all that matters.
    await db
      .delete(playlistVideosTable)
      .where(
        and(
          eq(playlistVideosTable.playlistId, playlist.id),
          eq(playlistVideosTable.videoId, parseId(videoId, "Video")),
        ),
      );
    return json({ success: true });
  },
);
