import Image from "next/image";
import Link from "next/link";
import type { Video } from "@/server/models/responses";
import { formatCount, formatDuration, timeAgo } from "@/utils/format";
import { BadgePill } from "./badge-pill";
import UserAvatar from "./user-avatar";

export default function VideoCard({ video }: { video: Video }) {
  const duration = formatDuration(video.durationSeconds);
  return (
    <div className="flex flex-col gap-3">
      <Link
        href={`/watch/${video.id}`}
        className="bg-muted relative aspect-video overflow-hidden rounded-xl"
      >
        {video.thumbnailUrl && (
          <Image
            src={video.thumbnailUrl}
            alt={video.title}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        )}
        {duration && (
          <span className="absolute right-2 bottom-2 rounded bg-black/80 px-1 text-xs text-white">
            {duration}
          </span>
        )}
      </Link>
      <div className="flex gap-3">
        <Link href={`/c/${video.channel.handle}`}>
          <UserAvatar name={video.channel.name} url={video.channel.avatarUrl} />
        </Link>
        <div className="min-w-0">
          <Link href={`/watch/${video.id}`} className="line-clamp-2 font-semibold">
            {video.title}
          </Link>
          <Link
            href={`/c/${video.channel.handle}`}
            className="text-muted-foreground block text-sm hover:underline"
          >
            {video.channel.name}
          </Link>
          {video.channel.type === "org" && (
            <p className="text-muted-foreground flex items-center gap-1 text-xs">
              by {video.uploader.displayName} <BadgePill badge={video.uploader.badge} />
            </p>
          )}
          <p className="text-muted-foreground text-sm">
            {formatCount(video.viewCount, "view")} · {timeAgo(video.createdAt)}
          </p>
        </div>
      </div>
    </div>
  );
}
