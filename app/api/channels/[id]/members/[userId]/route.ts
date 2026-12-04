/**
 * PATCH  /api/channels/[id]/members/[userId]: owner gives or removes a badge.
 * DELETE /api/channels/[id]/members/[userId]: owner removes a member, or a member leaves.
 *
 * The owner's own row is fixed: it carries the Teacher badge on class
 * channels, and an owner cannot leave the channel they own.
 */

import { and, eq } from "drizzle-orm";
import { requireChannelOwner } from "@/server/auth/permissions";
import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { channelMembersTable } from "@/server/db/schema";
import { badRequest, forbidden, json, parseId, readBody, route } from "@/server/http";
import { SetBadgeInput } from "@/server/models/inputs";
import { findBadgeBySlug } from "@/server/queries/badges";
import { findChannelOrThrow } from "@/server/queries/channels";
import { findMemberOrThrow, toMember } from "@/server/queries/members";

type Ctx = RouteContext<"/api/channels/[id]/members/[userId]">;

async function loadTarget(ctx: Ctx) {
  const { id, userId } = await ctx.params;
  const channel = await findChannelOrThrow(parseId(id, "Channel"));
  const member = await findMemberOrThrow(channel.id, parseId(userId, "Member"));
  return { channel, member };
}

const memberWhere = (channelId: string, userId: string) =>
  and(eq(channelMembersTable.channelId, channelId), eq(channelMembersTable.userId, userId));

export const PATCH = route(async (req, ctx: Ctx) => {
  const subject = await requireSubject();
  const { channel, member } = await loadTarget(ctx);
  requireChannelOwner(channel, subject);
  if (member.role === "owner") throw badRequest("The owner's badge cannot be changed.");

  const { badge: slug } = await readBody(req, SetBadgeInput);
  let badgeId: number | null = null;
  if (slug) {
    const badge = await findBadgeBySlug(slug);
    if (!badge || !channel.orgKind || !badge.allowedIn.includes(channel.orgKind)) {
      throw badRequest(`The ${slug} badge cannot be given in a ${channel.orgKind ?? "personal"} channel.`);
    }
    badgeId = badge.id;
  }

  await db
    .update(channelMembersTable)
    .set({ badgeId })
    .where(memberWhere(channel.id, member.userId));
  return json({ member: toMember(await findMemberOrThrow(channel.id, member.userId)) });
});

export const DELETE = route(async (_req, ctx: Ctx) => {
  const subject = await requireSubject();
  const { channel, member } = await loadTarget(ctx);
  if (subject.id !== member.userId && subject.id !== channel.ownerId) throw forbidden();
  if (member.role === "owner") throw badRequest("The owner cannot leave their own channel.");

  await db.delete(channelMembersTable).where(memberWhere(channel.id, member.userId));
  return json({ success: true });
});
