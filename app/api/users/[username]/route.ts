/** GET /api/users/[username]: public profile page data, including badges earned in every channel. */

import { db } from "@/server/db";
import { json, notFound, route } from "@/server/http";
import { toBadge } from "@/server/queries/badges";
import { findPersonalChannel, toChannel } from "@/server/queries/channels";
import { toProfileWithBio } from "@/server/queries/profiles";

export const GET = route(async (_req, ctx: RouteContext<"/api/users/[username]">) => {
  const { username } = await ctx.params;
  const profile = await db.query.profilesTable.findFirst({
    where: { username: username.toLowerCase() },
  });
  if (!profile) throw notFound("User");

  const [personal, badged] = await Promise.all([
    findPersonalChannel(profile.id),
    db.query.channelMembersTable.findMany({
      where: { userId: profile.id, badgeId: { isNotNull: true } },
      with: { badge: true, channel: { columns: { handle: true, name: true } } },
    }),
  ]);

  return json({
    profile: toProfileWithBio(profile),
    personalChannel: await toChannel(personal),
    badges: badged.flatMap((m) =>
      m.badge ? [{ badge: toBadge(m.badge), channel: m.channel }] : [],
    ),
  });
});
