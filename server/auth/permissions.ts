/**
 * Channel permission rules from the "Authentication" table in the Backend
 * Mapping doc. The API enforces these itself because the server connects to
 * Postgres directly (bypassing RLS); keep every role check in this file.
 *
 * - Personal channel: only its owner can post.
 * - Org channel: the owner and every member can post and manage playlists;
 *   only the owner manages members and badges.
 */

import { db } from "@/server/db";
import { forbidden } from "@/server/http";
import type { Subject } from "@/server/models/auth";
import type { MemberRole } from "@/server/models/responses";
import type { ChannelRow } from "@/server/queries/channels";

export async function getChannelRole(
  channel: ChannelRow,
  userId: string | undefined,
): Promise<MemberRole | null> {
  if (!userId) return null;
  if (channel.ownerId === userId) return "owner";
  if (channel.type === "personal") return null;
  const membership = await db.query.channelMembersTable.findFirst({
    where: { channelId: channel.id, userId },
  });
  return membership?.role ?? null;
}

export async function requireChannelMember(channel: ChannelRow, subject: Subject) {
  const role = await getChannelRole(channel, subject.id);
  if (!role) throw forbidden("Only members of this channel can do that.");
  return role;
}

export function requireChannelOwner(channel: ChannelRow, subject: Subject) {
  if (channel.ownerId !== subject.id) {
    throw forbidden("Only the channel owner can do that.");
  }
}

/** Content (videos, comments) can be removed by its creator or the channel owner. */
export function requireCreatorOrOwner(
  channel: ChannelRow,
  creatorId: string,
  subject: Subject,
) {
  if (creatorId !== subject.id && channel.ownerId !== subject.id) {
    throw forbidden("Only the creator or the channel owner can do that.");
  }
}

/**
 * Uploads are stored under `<userId>/...` (see POST /api/uploads). Saving a
 * path that is not under the caller's folder would let someone attach
 * another user's file, so every saved path is checked here.
 */
export function requireOwnUpload(subject: Subject, path: string | null | undefined) {
  if (path && !path.startsWith(`${subject.id}/`)) {
    throw forbidden("That file was not uploaded by you.");
  }
}
