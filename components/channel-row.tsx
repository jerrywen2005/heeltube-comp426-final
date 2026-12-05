import Link from "next/link";
import type { Channel } from "@/server/models/responses";
import { formatCount } from "@/utils/format";
import { OrgKindLabel } from "./badge-pill";
import UserAvatar from "./user-avatar";

/** One channel in a list (search results), linking to its page. */
export default function ChannelRow({ channel }: { channel: Channel }) {
  return (
    <Link
      href={`/c/${channel.handle}`}
      className="hover:bg-muted flex items-center gap-4 rounded-xl p-3"
    >
      <UserAvatar name={channel.name} url={channel.avatarUrl} className="size-16" />
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-semibold">
          {channel.name} <OrgKindLabel orgKind={channel.orgKind} />
        </p>
        <p className="text-muted-foreground text-sm">
          @{channel.handle} · {formatCount(channel.subscriberCount, "subscriber")} ·{" "}
          {formatCount(channel.videoCount, "video")}
        </p>
        {channel.description && (
          <p className="text-muted-foreground line-clamp-1 text-sm">{channel.description}</p>
        )}
      </div>
    </Link>
  );
}
