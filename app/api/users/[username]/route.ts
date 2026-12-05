/**
 * GET /api/users/[username]: public profile page data, including badges
 * earned in every channel and the org channels this person runs.
 */

import { db } from "@/server/db";
import { json, notFound, route } from "@/server/http";
import type { UserProfile } from "@/server/models/responses";
import { toBadge, toBadgeOrNull } from "@/server/queries/badges";
import { findPersonalChannel, toChannel, toChannelRef } from "@/server/queries/channels";
import { toProfileWithBio } from "@/server/queries/profiles";

export const GET = route(async (_req, ctx: RouteContext<"/api/users/[username]">) => {
  const { username } = await ctx.params;
  const profile = await db.query.profilesTable.findFirst({
    where: { username: username.toLowerCase() },
  });
  if (!profile) throw notFound("User");

  // One query covers both lists: `badges` (from the API doc) only needs the
  // badged rows, and `roles` also needs owner rows, since owning a club or
  // organization channel comes with no badge.
  const [personal, notable] = await Promise.all([
    findPersonalChannel(profile.id),
    db.query.channelMembersTable.findMany({
      where: {
        userId: profile.id,
        OR: [{ role: "owner" }, { badgeId: { isNotNull: true } }],
      },
      with: { badge: true, channel: true },
      orderBy: { joinedAt: "asc" },
    }),
  ]);

  return json<UserProfile>({
    profile: toProfileWithBio(profile),
    personalChannel: await toChannel(personal),
    badges: notable.flatMap((m) =>
      m.badge
        ? [
            {
              badge: toBadge(m.badge),
              channel: { handle: m.channel.handle, name: m.channel.name },
            },
          ]
        : [],
    ),
    roles: notable.map((m) => ({
      channel: toChannelRef(m.channel),
      role: m.role,
      badge: toBadgeOrNull(m.badge),
    })),
  });
});
