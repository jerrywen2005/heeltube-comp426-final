"use client";

/** Home feed: every video, newest first. Public. */

import VideoGrid from "@/components/video-grid";
import { useVideoFeed } from "@/utils/api/hooks";

export default function HomePage() {
  const feed = useVideoFeed("/api/videos");
  return (
    <div className="mx-auto max-w-7xl pt-4">
      <VideoGrid feed={feed} emptyMessage="No videos yet. Be the first to upload!" />
    </div>
  );
}
