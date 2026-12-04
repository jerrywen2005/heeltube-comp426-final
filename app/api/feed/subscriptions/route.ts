/** GET /api/feed/subscriptions: videos only from subscribed channels, newest first. */

import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { json, readQuery, route } from "@/server/http";
import { Pagination } from "@/server/models/inputs";
import { findVideos } from "@/server/queries/videos";

export const GET = route(async (req) => {
  const subject = await requireSubject();
  const { limit, offset } = readQuery(req, Pagination);

  const subscriptions = await db.query.subscriptionsTable.findMany({
    where: { subscriberId: subject.id },
    columns: { channelId: true },
  });
  const channelIds = subscriptions.map((s) => s.channelId);
  if (channelIds.length === 0) return json({ videos: [] });

  const videos = await findVideos({
    where: { channelId: { in: channelIds } },
    orderBy: { createdAt: "desc" },
    limit,
    offset,
  });
  return json({ videos });
});
