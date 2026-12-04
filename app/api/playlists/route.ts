/** POST /api/playlists: a channel member creates a playlist on that channel. */

import { requireChannelMember } from "@/server/auth/permissions";
import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { playlistsTable } from "@/server/db/schema";
import { json, readBody, route } from "@/server/http";
import { CreatePlaylistInput } from "@/server/models/inputs";
import { findChannelOrThrow } from "@/server/queries/channels";
import { toPlaylist } from "@/server/queries/playlists";

export const POST = route(async (req) => {
  const subject = await requireSubject();
  const input = await readBody(req, CreatePlaylistInput);
  const channel = await findChannelOrThrow(input.channelId);
  await requireChannelMember(channel, subject);

  const [playlist] = await db
    .insert(playlistsTable)
    .values({ ...input, createdBy: subject.id })
    .returning();
  return json({ playlist: await toPlaylist(playlist) }, 201);
});
