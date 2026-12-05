"use client";

/**
 * Channel page (/c/<handle>), for both personal and org channels.
 * Tabs: Videos, Playlists, and (org channels only) Members.
 */

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { OrgKindLabel } from "@/components/badge-pill";
import ChannelMembers from "@/components/channel-members";
import ChannelPlaylists from "@/components/channel-playlists";
import { ChannelLeaders, ProfileRoles } from "@/components/channel-roles";
import EditChannelForm from "@/components/edit-channel-form";
import Loading from "@/components/loading";
import SubscribeButton from "@/components/subscribe-button";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import UserAvatar from "@/components/user-avatar";
import VideoGrid from "@/components/video-grid";
import type {
  Channel,
  MemberRole,
  ProfileSummary,
} from "@/server/models/responses";
import { apiFetch } from "@/utils/api/client";
import { useVideoFeed } from "@/utils/api/hooks";

type ChannelPageData = {
  channel: Channel;
  owner: ProfileSummary;
  isSubscribed: boolean;
  myRole: MemberRole | null;
};

export default function ChannelPage() {
  const { handle } = useParams<{ handle: string }>();
  const { data, error, isLoading } = useQuery({
    queryKey: ["/api/channels", handle],
    queryFn: () => apiFetch<ChannelPageData>(`/api/channels/${handle}`),
  });
  const [editing, setEditing] = useState(false);

  if (isLoading) return <Loading />;
  if (error || !data) return <p className="p-6">{error?.message ?? "Channel not found."}</p>;

  const { channel, owner, isSubscribed, myRole } = data;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 pt-4">
      {channel.bannerUrl && (
        <div className="relative aspect-[6/1] overflow-hidden rounded-xl">
          <Image src={channel.bannerUrl} alt="" fill className="object-cover" />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <UserAvatar name={channel.name} url={channel.avatarUrl} className="size-20" />
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              {channel.name} <OrgKindLabel orgKind={channel.orgKind} />
            </h1>
            <p className="text-muted-foreground text-sm">
              @{channel.handle} · {channel.videoCount} videos
            </p>
            {channel.description && <p className="mt-1 text-sm">{channel.description}</p>}
            {/* The org channel's owner appears under Leadership, with their badge. */}
            {channel.type === "personal" ? (
              <ProfileRoles username={owner.username} />
            ) : (
              <ChannelLeaders channelId={channel.id} />
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {myRole === "owner" && !editing && (
            <Button variant="secondary" onClick={() => setEditing(true)}>
              Edit channel
            </Button>
          )}
          {myRole && (
            <Button asChild variant="secondary">
              <Link href={`/upload?channel=${channel.id}`}>Upload here</Link>
            </Button>
          )}
          <SubscribeButton
            channelId={channel.id}
            ownerId={owner.id}
            initialSubscribed={isSubscribed}
            initialCount={channel.subscriberCount}
          />
        </div>
      </div>

      {editing && <EditChannelForm channel={channel} onDone={() => setEditing(false)} />}

      <Tabs defaultValue="videos">
        <TabsList>
          <TabsTrigger value="videos">Videos</TabsTrigger>
          <TabsTrigger value="playlists">Playlists</TabsTrigger>
          {channel.type === "org" && <TabsTrigger value="members">Members</TabsTrigger>}
        </TabsList>
        <TabsContent value="videos" className="pt-4">
          <ChannelVideos channelId={channel.id} />
        </TabsContent>
        <TabsContent value="playlists" className="pt-4">
          <ChannelPlaylists channelId={channel.id} myRole={myRole} />
        </TabsContent>
        {channel.type === "org" && (
          <TabsContent value="members" className="pt-4">
            <ChannelMembers channel={channel} myRole={myRole} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function ChannelVideos({ channelId }: { channelId: string }) {
  const feed = useVideoFeed(`/api/channels/${channelId}/videos`, { sort: "newest" });
  return <VideoGrid feed={feed} emptyMessage="This channel has not posted any videos yet." />;
}
