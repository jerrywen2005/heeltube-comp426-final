"use client";

/**
 * Hooks for data several pages share. Page-specific queries live in the page.
 */

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { Channel, Membership, ProfileWithBio, Video } from "@/server/models/responses";
import { apiFetch, ApiClientError, withQuery } from "./client";

export type Me = {
  profile: ProfileWithBio;
  personalChannel: Channel;
  memberships: Membership[];
};

/** The signed-in user, or `null` when logged out (a 401 is not an error here). */
export function useMe() {
  return useQuery({
    queryKey: ["/api/me"],
    queryFn: async () => {
      try {
        return await apiFetch<Me>("/api/me");
      } catch (error) {
        if (error instanceof ApiClientError && error.status === 401) return null;
        throw error;
      }
    },
  });
}

export const PAGE_SIZE = 20;

/**
 * Infinite scrolling over any endpoint that returns `{ videos: Video[] }`
 * with limit/offset paging (home feed, subscriptions, channel, search).
 */
export function useVideoFeed(
  path: string,
  params: Record<string, string | number | boolean | undefined> = {},
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: [path, params],
    enabled,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      apiFetch<{ videos: Video[] }>(
        withQuery(path, { ...params, limit: PAGE_SIZE, offset: pageParam }),
      ),
    // A short page means we reached the end.
    getNextPageParam: (last, pages) =>
      last.videos.length < PAGE_SIZE ? undefined : pages.length * PAGE_SIZE,
  });
}
