"use client";

/** Only videos from channels the user subscribes to, newest first. */

import VideoGrid from "@/components/video-grid";
import { useVideoFeed } from "@/utils/api/hooks";

export default function SubscriptionsFeed() {
  const feed = useVideoFeed("/api/feed/subscriptions");
  return (
    <div className="mx-auto max-w-7xl pt-4">
      <h1 className="mb-6 text-2xl font-bold">Subscriptions</h1>
      <VideoGrid
        feed={feed}
        emptyMessage="Subscribe to a class, club, or creator to see their videos here."
      />
    </div>
  );
}
