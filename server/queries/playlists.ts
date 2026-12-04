import { inArray } from "drizzle-orm";
import { db } from "@/server/db";
import { playlistVideosTable, type playlistsTable } from "@/server/db/schema";
import { notFound } from "@/server/http";
import type { Playlist } from "@/server/models/responses";
import { countBy } from "./counts";
import { publicUrl } from "./storage";

export type PlaylistRow = typeof playlistsTable.$inferSelect;

/** Serializes playlists; a playlist's thumbnail is its first video's thumbnail. */
export async function toPlaylists(rows: PlaylistRow[]): Promise<Playlist[]> {
  const ids = rows.map((p) => p.id);
  const videoCount = await countBy(playlistVideosTable, playlistVideosTable.playlistId, ids);

  const firstThumbnail = new Map<string, string | null>();
  if (ids.length > 0) {
    const items = await db.query.playlistVideosTable.findMany({
      where: { RAW: (t) => inArray(t.playlistId, ids) },
      with: { video: { columns: { thumbnailPath: true } } },
      orderBy: { position: "asc" },
    });
    for (const item of items) {
      if (!firstThumbnail.has(item.playlistId)) {
        firstThumbnail.set(item.playlistId, item.video.thumbnailPath);
      }
    }
  }

  return rows.map((p) => ({
    id: p.id,
    channelId: p.channelId,
    title: p.title,
    description: p.description,
    videoCount: videoCount(p.id),
    thumbnailUrl: publicUrl("thumbnails", firstThumbnail.get(p.id) ?? null),
  }));
}

export async function toPlaylist(row: PlaylistRow) {
  const [playlist] = await toPlaylists([row]);
  return playlist;
}

export async function findPlaylistOrThrow(id: string) {
  const playlist = await db.query.playlistsTable.findFirst({
    where: { id },
    with: { channel: true },
  });
  if (!playlist) throw notFound("Playlist");
  return playlist;
}

