/**
 * Badges are stored per membership, so "what badge does this person show
 * here?" always means "in this channel". These helpers answer that for a
 * whole page of videos or comments in one query.
 */

import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/server/db";
import { badgesTable, channelMembersTable } from "@/server/db/schema";
import type { Badge, BadgeSlug } from "@/server/models/responses";

export type BadgeRow = typeof badgesTable.$inferSelect;

export const toBadge = (b: BadgeRow): Badge => ({
  slug: b.slug as BadgeSlug,
  label: b.label,
  color: b.color,
});

export const toBadgeOrNull = (b: BadgeRow | null | undefined) => (b ? toBadge(b) : null);

export async function findBadgeBySlug(slug: BadgeSlug) {
  return db.query.badgesTable.findFirst({ where: { slug } });
}

const key = (channelId: string, userId: string) => `${channelId}:${userId}`;

/** Looks up each (channel, user) pair's badge; missing pairs have none. */
export async function badgeLookup(pairs: { channelId: string; userId: string }[]) {
  const lookup = new Map<string, Badge>();
  if (pairs.length === 0) return () => null;

  const rows = await db
    .select({
      channelId: channelMembersTable.channelId,
      userId: channelMembersTable.userId,
      badge: badgesTable,
    })
    .from(channelMembersTable)
    .innerJoin(badgesTable, eq(badgesTable.id, channelMembersTable.badgeId))
    .where(
      and(
        inArray(channelMembersTable.channelId, [...new Set(pairs.map((p) => p.channelId))]),
        inArray(channelMembersTable.userId, [...new Set(pairs.map((p) => p.userId))]),
      ),
    );

  for (const row of rows) lookup.set(key(row.channelId, row.userId), toBadge(row.badge));
  return (channelId: string, userId: string) => lookup.get(key(channelId, userId)) ?? null;
}
