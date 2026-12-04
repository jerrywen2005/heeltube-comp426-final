/**
 * GET   /api/channels/[handle]: channel page data (public).
 * PATCH /api/channels/[id]: edit a channel (owner only).
 *
 * Next.js allows one dynamic segment name per folder, so this route's
 * segment is a *handle* for GET (readable URLs) and a uuid *id* for PATCH.
 */

import { eq } from "drizzle-orm";
import {
  getChannelRole,
  requireChannelOwner,
  requireOwnUpload,
} from "@/server/auth/permissions";
import { getSubject, requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { channelsTable } from "@/server/db/schema";
import { json, notFound, parseId, readBody, route } from "@/server/http";
import { UpdateChannelInput } from "@/server/models/inputs";
import { findChannelOrThrow, toChannel } from "@/server/queries/channels";
import { toProfileSummary } from "@/server/queries/profiles";

type Ctx = RouteContext<"/api/channels/[id]">;

export const GET = route(async (_req, ctx: Ctx) => {
  const { id: handle } = await ctx.params;
  const channel = await db.query.channelsTable.findFirst({
    where: { handle: handle.toLowerCase() },
    with: { owner: true },
  });
  if (!channel) throw notFound("Channel");

  const subject = await getSubject();
  const [subscription, myRole] = await Promise.all([
    subject
      ? db.query.subscriptionsTable.findFirst({
          where: { subscriberId: subject.id, channelId: channel.id },
        })
      : undefined,
    getChannelRole(channel, subject?.id),
  ]);

  return json({
    channel: await toChannel(channel),
    owner: toProfileSummary(channel.owner),
    isSubscribed: Boolean(subscription),
    myRole,
  });
});

export const PATCH = route(async (req, ctx: Ctx) => {
  const subject = await requireSubject();
  const channel = await findChannelOrThrow(parseId((await ctx.params).id, "Channel"));
  requireChannelOwner(channel, subject);

  const input = await readBody(req, UpdateChannelInput);
  requireOwnUpload(subject, input.avatarPath);
  requireOwnUpload(subject, input.bannerPath);

  const [updated] = await db
    .update(channelsTable)
    .set(input)
    .where(eq(channelsTable.id, channel.id))
    .returning();

  return json({ channel: await toChannel(updated) });
});
