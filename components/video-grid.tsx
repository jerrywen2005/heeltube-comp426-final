"use client";

/**
 * Infinite-scrolling grid for any `useVideoFeed` result. When the sentinel
 * below the grid scrolls into view, the next page loads.
 */

import { InView } from "react-intersection-observer";
import type { useVideoFeed } from "@/utils/api/hooks";
import Loading from "./loading";
import VideoCard from "./video-card";

export default function VideoGrid({
  feed,
  emptyMessage = "No videos yet.",
}: {
  feed: ReturnType<typeof useVideoFeed>;
  emptyMessage?: string;
}) {
  const videos = feed.data?.pages.flatMap((page) => page.videos) ?? [];

  if (feed.isError) {
    return <p className="text-destructive p-6">{feed.error.message}</p>;
  }
  if (!feed.isLoading && videos.length === 0) {
    return <p className="text-muted-foreground p-6">{emptyMessage}</p>;
  }

  return (
    <>
      <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {videos.map((video) => (
          <VideoCard key={video.id} video={video} />
        ))}
      </div>
      {feed.hasNextPage && (
        <InView onChange={(inView) => inView && !feed.isFetching && feed.fetchNextPage()} />
      )}
      {(feed.isLoading || feed.isFetchingNextPage) && <Loading />}
    </>
  );
}
