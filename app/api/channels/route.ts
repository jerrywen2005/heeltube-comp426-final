/**
 * POST /api/channels: create an org channel. The creator becomes its owner.
 *
 * The owner also gets a `channel_members` row (role "owner") so the Members
 * tab and badges work the same for owners and members. A class channel's
 * owner gets the Teacher badge on that row.
 */

import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { channelMembersTable, channelsTable } from "@/server/db/schema";
import { badRequest, json, readBody, route } from "@/server/http";
import { CreateChannelInput } from "@/server/models/inputs";
import { findBadgeBySlug } from "@/server/queries/badges";
import { toChannel } from "@/server/queries/channels";

export const POST = route(async (req) => {
  const subject = await requireSubject();
  const input = await readBody(req, CreateChannelInput);

  const existing = await db.query.channelsTable.findFirst({
    where: { handle: input.handle },
  });
  if (existing) throw badRequest("That handle is taken.");

  const teacher = input.orgKind === "class" ? await findBadgeBySlug("teacher") : undefined;

  const channel = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(channelsTable)
      .values({
        ownerId: subject.id,
        type: "org",
        orgKind: input.orgKind,
        handle: input.handle,
        name: input.name,
        description: input.description,
      })
      .returning();
    // The live database has an `on_org_channel_created` trigger that already
    // inserts this owner row, so a plain insert hit the primary key and every
    // create failed with "That already exists." Upserting works with or
    // without the trigger, and still sets the Teacher badge, which it doesn't.
    await tx
      .insert(channelMembersTable)
      .values({
        channelId: created.id,
        userId: subject.id,
        role: "owner",
        badgeId: teacher?.id ?? null,
      })
      .onConflictDoUpdate({
        target: [channelMembersTable.channelId, channelMembersTable.userId],
        set: { role: "owner", badgeId: teacher?.id ?? null },
      });
    return created;
  });

  return json({ channel: await toChannel(channel) }, 201);
});
