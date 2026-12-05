"use client";

/** The "up next" list on the watch page when playing through a playlist. */

import Link from "next/link";
import type { PlaylistDetail } from "@/utils/api/hooks";
import { cn } from "@/utils/cn";

export default function PlaylistQueue({
  detail,
  currentVideoId,
}: {
  detail: PlaylistDetail;
  currentVideoId: string;
}) {
  const { playlist, videos } = detail;
  const current = videos.findIndex((item) => item.video.id === currentVideoId);

  return (
    <div className="rounded-xl border">
      <div className="border-b p-3">
        <Link href={`/playlist/${playlist.id}`} className="font-semibold hover:underline">
          {playlist.title}
        </Link>
        <p className="text-muted-foreground text-xs">
          {current + 1} / {videos.length}
        </p>
      </div>
      <ol className="max-h-72 overflow-y-auto py-1">
        {videos.map(({ video }, i) => (
          <li key={video.id}>
            <Link
              href={`/watch/${video.id}?list=${playlist.id}`}
              className={cn(
                "hover:bg-muted flex gap-3 px-3 py-2 text-sm",
                i === current && "bg-muted font-semibold",
              )}
            >
              <span className="text-muted-foreground w-5 text-right">{i + 1}</span>
              <span className="line-clamp-1">{video.title}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
