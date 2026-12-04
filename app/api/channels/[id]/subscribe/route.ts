/**
 * POST   /api/channels/[id]/subscribe: subscribe.
 * DELETE /api/channels/[id]/subscribe: unsubscribe.
 *
 * Both are idempotent and return the fresh subscriber count, so the button
 * can render the server's answer instead of guessing.
 */

import { and, eq } from "drizzle-orm";
import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { subscriptionsTable } from "@/server/db/schema";
import { json, parseId, route } from "@/server/http";
import { findChannelOrThrow } from "@/server/queries/channels";

type Ctx = RouteContext<"/api/channels/[id]/subscribe">;

async function subscriberCount(channelId: string) {
  return db.$count(subscriptionsTable, eq(subscriptionsTable.channelId, channelId));
}

export const POST = route(async (_req, ctx: Ctx) => {
  const subject = await requireSubject();
  const channel = await findChannelOrThrow(parseId((await ctx.params).id, "Channel"));
  await db
    .insert(subscriptionsTable)
    .values({ subscriberId: subject.id, channelId: channel.id })
    .onConflictDoNothing();
  return json({ subscribed: true, subscriberCount: await subscriberCount(channel.id) });
});

export const DELETE = route(async (_req, ctx: Ctx) => {
  const subject = await requireSubject();
  const channel = await findChannelOrThrow(parseId((await ctx.params).id, "Channel"));
  await db
    .delete(subscriptionsTable)
    .where(
      and(
        eq(subscriptionsTable.subscriberId, subject.id),
        eq(subscriptionsTable.channelId, channel.id),
      ),
    );
  return json({ subscribed: false, subscriberCount: await subscriberCount(channel.id) });
});
