/**
 * POST /api/playlists/[id]/videos: add a video to a playlist (channel member).
 *
 * Playlists only hold videos from their own channel, so a class playlist
 * stays a curated list of that class's content. Without a `position` the
 * video goes to the end; with one, later videos shift down to make room.
 */

import { and, eq, gte, max, sql } from "drizzle-orm";
import { requireChannelMember } from "@/server/auth/permissions";
import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { playlistVideosTable } from "@/server/db/schema";
import { badRequest, json, parseId, readBody, route } from "@/server/http";
import { AddPlaylistVideoInput } from "@/server/models/inputs";
import { findPlaylistOrThrow } from "@/server/queries/playlists";
import { findVideoOrThrow } from "@/server/queries/videos";

export const POST = route(async (req, ctx: RouteContext<"/api/playlists/[id]/videos">) => {
  const subject = await requireSubject();
  const playlist = await findPlaylistOrThrow(parseId((await ctx.params).id, "Playlist"));
  await requireChannelMember(playlist.channel, subject);

  const input = await readBody(req, AddPlaylistVideoInput);
  const video = await findVideoOrThrow(input.videoId);
  if (video.channelId !== playlist.channelId) {
    throw badRequest("Only videos from this channel can be added to its playlists.");
  }

  const inPlaylist = eq(playlistVideosTable.playlistId, playlist.id);
  const position = await db.transaction(async (tx) => {
    const [{ last }] = await tx
      .select({ last: max(playlistVideosTable.position) })
      .from(playlistVideosTable)
      .where(inPlaylist);
    const end = (last ?? -1) + 1;
    const target = Math.min(input.position ?? end, end);

    if (target < end) {
      await tx
        .update(playlistVideosTable)
        .set({ position: sql`${playlistVideosTable.position} + 1` })
        .where(and(inPlaylist, gte(playlistVideosTable.position, target)));
    }
    await tx
      .insert(playlistVideosTable)
      .values({ playlistId: playlist.id, videoId: video.id, position: target });
    return target;
  });

  return json({ success: true, position }, 201);
});
