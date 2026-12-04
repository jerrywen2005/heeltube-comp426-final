/** GET /api/channels/[id]/videos: a channel's videos, newest or most viewed first. */

import { json, parseId, readQuery, route } from "@/server/http";
import { ChannelVideosQuery } from "@/server/models/inputs";
import { findChannelOrThrow } from "@/server/queries/channels";
import { findVideos } from "@/server/queries/videos";

export const GET = route(async (req, ctx: RouteContext<"/api/channels/[id]/videos">) => {
  const channel = await findChannelOrThrow(parseId((await ctx.params).id, "Channel"));
  const { sort, limit, offset } = readQuery(req, ChannelVideosQuery);

  const videos = await findVideos({
    where: { channelId: channel.id },
    orderBy:
      sort === "popular"
        ? { viewCount: "desc", createdAt: "desc" }
        : { createdAt: "desc" },
    limit,
    offset,
  });
  return json({ videos });
});
