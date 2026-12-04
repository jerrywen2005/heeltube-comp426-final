/**
 * GET  /api/channels/[id]/members: members and their badges (public).
 * POST /api/channels/[id]/members: owner adds a member by username.
 *
 * Only org channels have members; a personal channel belongs to one person.
 */

import { requireChannelOwner } from "@/server/auth/permissions";
import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { channelMembersTable } from "@/server/db/schema";
import { badRequest, json, notFound, parseId, readBody, route } from "@/server/http";
import { AddMemberInput } from "@/server/models/inputs";
import { findChannelOrThrow } from "@/server/queries/channels";
import { findMemberOrThrow, toMember } from "@/server/queries/members";

type Ctx = RouteContext<"/api/channels/[id]/members">;

export const GET = route(async (_req, ctx: Ctx) => {
  const channel = await findChannelOrThrow(parseId((await ctx.params).id, "Channel"));
  const members = await db.query.channelMembersTable.findMany({
    where: { channelId: channel.id },
    with: { user: true, badge: true },
    orderBy: { joinedAt: "asc" },
  });
  return json({ members: members.map(toMember) });
});

export const POST = route(async (req, ctx: Ctx) => {
  const subject = await requireSubject();
  const channel = await findChannelOrThrow(parseId((await ctx.params).id, "Channel"));
  requireChannelOwner(channel, subject);
  if (channel.type === "personal") {
    throw badRequest("Personal channels do not have members.");
  }

  const { username } = await readBody(req, AddMemberInput);
  const user = await db.query.profilesTable.findFirst({ where: { username } });
  if (!user) throw notFound("User");

  const existing = await db.query.channelMembersTable.findFirst({
    where: { channelId: channel.id, userId: user.id },
  });
  if (existing) throw badRequest(`@${username} is already a member.`);

  await db.insert(channelMembersTable).values({ channelId: channel.id, userId: user.id });
  return json({ member: toMember(await findMemberOrThrow(channel.id, user.id)) }, 201);
});
