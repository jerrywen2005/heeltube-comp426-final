"use client";

/**
 * Hooks for data several pages share. Page-specific queries live in the page.
 */

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type {
  Channel,
  MemberRole,
  Membership,
  Playlist,
  ProfileWithBio,
  Video,
} from "@/server/models/responses";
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

/**
 * The signed-in user's role in a channel, from `useMe` (no extra request).
 * Only for showing or hiding controls; the API checks permissions itself.
 */
export function useMyRole(channelId: string | undefined): MemberRole | null {
  const { data: me } = useMe();
  if (!me || !channelId) return null;
  if (me.personalChannel.id === channelId) return "owner";
  return me.memberships.find((m) => m.channel.id === channelId)?.role ?? null;
}

export type PlaylistDetail = {
  playlist: Playlist;
  channel: Channel;
  videos: { video: Video; position: number }[];
};

/** One playlist with its videos in order (playlist page and watch-page queue). */
export function usePlaylist(id: string | null) {
  return useQuery({
    queryKey: ["/api/playlists", id],
    enabled: Boolean(id),
    queryFn: () => apiFetch<PlaylistDetail>(`/api/playlists/${id}`),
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
