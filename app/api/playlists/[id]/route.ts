/**
 * GET    /api/playlists/[id]: a playlist with its videos in order (public).
 * PATCH  /api/playlists/[id]: rename or edit the description (channel member).
 * DELETE /api/playlists/[id]: delete the playlist, not its videos (channel member).
 */

import { eq } from "drizzle-orm";
import { requireChannelMember } from "@/server/auth/permissions";
import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { playlistsTable } from "@/server/db/schema";
import { json, parseId, readBody, route } from "@/server/http";
import { UpdatePlaylistInput } from "@/server/models/inputs";
import { toChannel } from "@/server/queries/channels";
import { findPlaylistOrThrow, toPlaylist } from "@/server/queries/playlists";
import { toVideos } from "@/server/queries/videos";

type Ctx = RouteContext<"/api/playlists/[id]">;

const loadPlaylist = async (ctx: Ctx) =>
  findPlaylistOrThrow(parseId((await ctx.params).id, "Playlist"));

export const GET = route(async (_req, ctx: Ctx) => {
  const playlist = await loadPlaylist(ctx);
  const items = await db.query.playlistVideosTable.findMany({
    where: { playlistId: playlist.id },
    with: { video: { with: { channel: true, uploader: true } } },
    orderBy: { position: "asc" },
  });
  const videos = await toVideos(items.map((item) => item.video));

  return json({
    playlist: await toPlaylist(playlist),
    channel: await toChannel(playlist.channel),
    videos: videos.map((video, i) => ({ video, position: items[i].position })),
  });
});

export const PATCH = route(async (req, ctx: Ctx) => {
  const subject = await requireSubject();
  const playlist = await loadPlaylist(ctx);
  await requireChannelMember(playlist.channel, subject);

  const input = await readBody(req, UpdatePlaylistInput);
  const [updated] = await db
    .update(playlistsTable)
    .set(input)
    .where(eq(playlistsTable.id, playlist.id))
    .returning();
  return json({ playlist: await toPlaylist(updated) });
});

export const DELETE = route(async (_req, ctx: Ctx) => {
  const subject = await requireSubject();
  const playlist = await loadPlaylist(ctx);
  await requireChannelMember(playlist.channel, subject);

  await db.delete(playlistsTable).where(eq(playlistsTable.id, playlist.id));
  return json({ success: true });
});
