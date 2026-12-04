/** GET /api/me/channels: channels the user can post to (fills the upload dropdown). */

import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { json, route } from "@/server/http";
import { findPersonalChannel, toChannels } from "@/server/queries/channels";

export const GET = route(async () => {
  const subject = await requireSubject();
  const [personal, memberships] = await Promise.all([
    findPersonalChannel(subject.id),
    db.query.channelMembersTable.findMany({
      where: { userId: subject.id },
      with: { channel: true },
      orderBy: { joinedAt: "asc" },
    }),
  ]);
  return json({
    channels: await toChannels([personal, ...memberships.map((m) => m.channel)]),
  });
});
