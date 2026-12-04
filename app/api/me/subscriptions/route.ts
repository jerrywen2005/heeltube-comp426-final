/** GET /api/me/subscriptions: channels the user subscribes to (sidebar list). */

import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { json, route } from "@/server/http";
import { toChannels } from "@/server/queries/channels";

export const GET = route(async () => {
  const subject = await requireSubject();
  const subscriptions = await db.query.subscriptionsTable.findMany({
    where: { subscriberId: subject.id },
    with: { channel: true },
    orderBy: { createdAt: "desc" },
  });
  return json({ channels: await toChannels(subscriptions.map((s) => s.channel)) });
});
