import { db } from "@/server/db";
import { channelsTable, subscriptionsTable, videosTable } from "@/server/db/schema";
import { notFound } from "@/server/http";
import type { Channel, ChannelRef } from "@/server/models/responses";
import { countBy } from "./counts";
import { publicUrl } from "./storage";

export type ChannelRow = typeof channelsTable.$inferSelect;

export const toChannelRef = (c: ChannelRow): ChannelRef => ({
  id: c.id,
  handle: c.handle,
  name: c.name,
  avatarUrl: publicUrl("avatars", c.avatarPath),
  type: c.type,
  orgKind: c.orgKind,
});

/** Serializes channels with their subscriber and video counts. */
export async function toChannels(rows: ChannelRow[]): Promise<Channel[]> {
  const ids = rows.map((c) => c.id);
  const [subscribers, videos] = await Promise.all([
    countBy(subscriptionsTable, subscriptionsTable.channelId, ids),
    countBy(videosTable, videosTable.channelId, ids),
  ]);
  return rows.map((c) => ({
    ...toChannelRef(c),
    description: c.description,
    bannerUrl: publicUrl("banners", c.bannerPath),
    subscriberCount: subscribers(c.id),
    videoCount: videos(c.id),
  }));
}

export async function toChannel(row: ChannelRow) {
  const [channel] = await toChannels([row]);
  return channel;
}

export async function findChannelOrThrow(id: string) {
  const channel = await db.query.channelsTable.findFirst({ where: { id } });
  if (!channel) throw notFound("Channel");
  return channel;
}

export async function findPersonalChannel(ownerId: string) {
  const channel = await db.query.channelsTable.findFirst({
    where: { ownerId, type: "personal" },
  });
  if (!channel) throw notFound("Personal channel");
  return channel;
}
