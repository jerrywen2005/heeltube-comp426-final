/**
 * GET /api/search: videos and channels matching `q`.
 *
 * Videos use Postgres full-text search on the generated `search_vector`
 * column (GIN-indexed), so "intro lecture" also finds "Introductory
 * lectures". `websearch_to_tsquery` accepts whatever a user types (quotes,
 * `-word`, `or`) without throwing on bad syntax. Channels are few and have
 * short names, so a plain ILIKE is enough there.
 *
 * `subscribedOnly=true` needs a login and limits both lists to channels the
 * caller subscribes to.
 */

import { requireSubject } from "@/server/auth/subject";
import { db } from "@/server/db";
import { json, readQuery, route } from "@/server/http";
import { SearchQuery } from "@/server/models/inputs";
import type { Channel, SearchResults, Video } from "@/server/models/responses";
import { toChannels } from "@/server/queries/channels";
import { findVideos } from "@/server/queries/videos";

/** Escapes LIKE wildcards so a search for "100%" matches the literal text. */
const escapeLike = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`);

export const GET = route(async (req) => {
  const { q, type, subscribedOnly, limit, offset } = readQuery(req, SearchQuery);

  // undefined means "any channel"; an array limits results to those channels.
  let channelIds: string[] | undefined;
  if (subscribedOnly) {
    const subject = await requireSubject();
    const subscriptions = await db.query.subscriptionsTable.findMany({
      where: { subscriberId: subject.id },
      columns: { channelId: true },
    });
    channelIds = subscriptions.map((s) => s.channelId);
    if (channelIds.length === 0) return json<SearchResults>({ videos: [], channels: [] });
  }

  let videos: Video[] = [];
  if (type !== "channels") {
    videos = await findVideos({
      where: {
        RAW: (t, { sql }) => sql`${t.searchVector} @@ websearch_to_tsquery('english', ${q})`,
        ...(channelIds && { channelId: { in: channelIds } }),
      },
      // Best match first; newer videos break ties so results are stable
      // across pages.
      orderBy: (t, { sql, desc }) => [
        sql`ts_rank(${t.searchVector}, websearch_to_tsquery('english', ${q})) desc`,
        desc(t.createdAt),
        desc(t.id),
      ],
      limit,
      offset,
    });
  }

  let channels: Channel[] = [];
  if (type !== "videos") {
    const rows = await db.query.channelsTable.findMany({
      where: {
        name: { ilike: `%${escapeLike(q)}%` },
        ...(channelIds && { id: { in: channelIds } }),
      },
      orderBy: { name: "asc", id: "asc" },
      limit,
      offset,
    });
    channels = await toChannels(rows);
  }

  return json<SearchResults>({ videos, channels });
});
