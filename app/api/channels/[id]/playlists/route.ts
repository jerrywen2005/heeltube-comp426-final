/** GET /api/channels/[id]/playlists: a channel's playlists (public). */

import { db } from "@/server/db";
import { json, parseId, route } from "@/server/http";
import { findChannelOrThrow } from "@/server/queries/channels";
import { toPlaylists } from "@/server/queries/playlists";

export const GET = route(async (_req, ctx: RouteContext<"/api/channels/[id]/playlists">) => {
  const channel = await findChannelOrThrow(parseId((await ctx.params).id, "Channel"));
  const rows = await db.query.playlistsTable.findMany({
    where: { channelId: channel.id },
    orderBy: { createdAt: "asc" },
  });
  return json({ playlists: await toPlaylists(rows) });
});
