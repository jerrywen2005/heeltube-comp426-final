import { db } from "@/server/db";
import type { channelMembersTable } from "@/server/db/schema";
import { notFound } from "@/server/http";
import type { Member } from "@/server/models/responses";
import { toBadgeOrNull, type BadgeRow } from "./badges";
import { toProfileSummary, type ProfileRow } from "./profiles";

type MemberRow = typeof channelMembersTable.$inferSelect & {
  user: ProfileRow;
  badge: BadgeRow | null;
};

export const toMember = (m: MemberRow): Member => ({
  user: toProfileSummary(m.user),
  role: m.role,
  badge: toBadgeOrNull(m.badge),
  joinedAt: m.joinedAt.toISOString(),
});

export async function findMemberOrThrow(channelId: string, userId: string) {
  const member = await db.query.channelMembersTable.findFirst({
    where: { channelId, userId },
    with: { user: true, badge: true },
  });
  if (!member) throw notFound("Member");
  return member;
}
