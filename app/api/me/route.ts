/**
 * GET   /api/me: the signed-in user's profile, personal channel, and org memberships.
 * PATCH /api/me: edit own profile.
 */

import { eq } from "drizzle-orm";
import { requireOwnUpload } from "@/server/auth/permissions";
import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { channelsTable, profilesTable } from "@/server/db/schema";
import { json, notFound, readBody, route } from "@/server/http";
import { UpdateProfileInput } from "@/server/models/inputs";
import type { Membership } from "@/server/models/responses";
import { toBadgeOrNull } from "@/server/queries/badges";
import { findPersonalChannel, toChannels } from "@/server/queries/channels";
import { toProfileWithBio } from "@/server/queries/profiles";

async function findProfileOrThrow(id: string) {
  const profile = await db.query.profilesTable.findFirst({ where: { id } });
  if (!profile) throw notFound("Profile");
  return profile;
}

export const GET = route(async () => {
  const subject = await requireSubject();
  const [profile, personal, memberships] = await Promise.all([
    findProfileOrThrow(subject.id),
    findPersonalChannel(subject.id),
    db.query.channelMembersTable.findMany({
      where: { userId: subject.id },
      with: { channel: true, badge: true },
      orderBy: { joinedAt: "asc" },
    }),
  ]);

  const [personalChannel, ...orgChannels] = await toChannels([
    personal,
    ...memberships.map((m) => m.channel),
  ]);

  return json({
    profile: toProfileWithBio(profile),
    personalChannel,
    memberships: memberships.map<Membership>((m, i) => ({
      channel: orgChannels[i],
      role: m.role,
      badge: toBadgeOrNull(m.badge),
    })),
  });
});

export const PATCH = route(async (req) => {
  const subject = await requireSubject();
  const input = await readBody(req, UpdateProfileInput);
  requireOwnUpload(subject, input.avatarPath);

  const [profile] = await db
    .update(profilesTable)
    .set({
      displayName: input.displayName,
      bio: input.bio,
      avatarPath: input.avatarPath,
    })
    .where(eq(profilesTable.id, subject.id))
    .returning();
  if (!profile) throw notFound("Profile");

  // A personal channel *is* the user's public face, so its name and icon
  // follow the profile instead of being edited separately.
  await db
    .update(channelsTable)
    .set({ name: profile.displayName, avatarPath: profile.avatarPath })
    .where(eq(channelsTable.id, (await findPersonalChannel(subject.id)).id));

  return json({ profile: toProfileWithBio(profile) });
});

