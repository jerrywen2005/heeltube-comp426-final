"use client";

/**
 * Watch page: player, video info, like and subscribe, comments.
 * Public; liking, subscribing, and commenting send logged-out users to /login.
 * With ?list=<playlistId> it shows the playlist's queue and plays the next
 * video when this one ends.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ThumbsUp, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { BadgePill, OrgKindLabel } from "@/components/badge-pill";
import CommentSection from "@/components/comment-section";
import Loading from "@/components/loading";
import PlaylistQueue from "@/components/playlist-queue";
import SubscribeButton from "@/components/subscribe-button";
import { Button } from "@/components/ui/button";
import UserAvatar from "@/components/user-avatar";
import type { VideoDetail } from "@/server/models/responses";
import { apiFetch } from "@/utils/api/client";
import { useMe, usePlaylist } from "@/utils/api/hooks";
import { formatCount, timeAgo } from "@/utils/format";

type LikeResult = { liked: boolean; likeCount: number };

export default function WatchPage() {
  // useSearchParams needs a Suspense boundary in the App Router.
  return (
    <Suspense fallback={<Loading />}>
      <Watch />
    </Suspense>
  );
}

function Watch() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const listId = useSearchParams().get("list");
  const { data: playlist } = usePlaylist(listId);

  const { data, error, isLoading } = useQuery({
    queryKey: ["/api/videos", id],
    queryFn: () => apiFetch<{ video: VideoDetail }>(`/api/videos/${id}`),
  });
  const video = data?.video;

  // Count one view per page load. The ref stops React Strict Mode's double
  // effect run in development from counting twice.
  const counted = useRef(false);
  useEffect(() => {
    if (counted.current) return;
    counted.current = true;
    apiFetch(`/api/videos/${id}/view`, { method: "POST" }).catch(() => {});
  }, [id]);

  const [like, setLike] = useState<LikeResult | null>(null);
  const liked = like?.liked ?? video?.likedByMe ?? false;
  const likeCount = like?.likeCount ?? video?.likeCount ?? 0;
  const toggleLike = useMutation({
    mutationFn: () =>
      apiFetch<LikeResult>(`/api/videos/${id}/like`, { method: liked ? "DELETE" : "POST" }),
    onSuccess: setLike,
  });

  const remove = useMutation({
    mutationFn: () => apiFetch(`/api/videos/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["/api/videos", id] });
      router.push(`/c/${video?.channel.handle}`);
    },
  });

  if (isLoading) return <Loading />;
  if (error || !video) return <p className="p-6">{error?.message ?? "Video not found."}</p>;

  const queue = playlist?.videos ?? [];
  const next = queue[queue.findIndex((item) => item.video.id === video.id) + 1]?.video;
  const playNext = () => {
    if (next) router.push(`/watch/${next.id}?list=${listId}`);
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 pt-4">
      <video
        key={video.videoUrl}
        src={video.videoUrl}
        poster={video.thumbnailUrl ?? undefined}
        controls
        autoPlay
        onEnded={playNext}
        className="aspect-video w-full rounded-xl bg-black"
      />
      <h1 className="text-xl font-bold">{video.title}</h1>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href={`/c/${video.channel.handle}`}>
            <UserAvatar name={video.channel.name} url={video.channel.avatarUrl} className="size-10" />
          </Link>
          <div>
            <Link href={`/c/${video.channel.handle}`} className="flex items-center gap-2 font-semibold">
              {video.channel.name} <OrgKindLabel orgKind={video.channel.orgKind} />
            </Link>
            {video.channel.type === "org" && (
              <p className="text-muted-foreground flex items-center gap-1 text-sm">
                Posted by {video.uploader.displayName} <BadgePill badge={video.uploader.badge} />
              </p>
            )}
          </div>
          <ChannelSubscribe video={video} />
        </div>

        <div className="flex gap-2">
          <Button
            variant={liked ? "default" : "secondary"}
            disabled={toggleLike.isPending}
            onClick={() => (me ? toggleLike.mutate() : router.push("/login"))}
          >
            <ThumbsUp /> {likeCount}
          </Button>
          {me?.profile.id === video.uploader.id && (
            <Button
              variant="secondary"
              disabled={remove.isPending}
              onClick={() => confirm("Delete this video?") && remove.mutate()}
            >
              <Trash2 /> Delete
            </Button>
          )}
        </div>
      </div>

      <div className="bg-muted rounded-xl p-4 text-sm">
        <p className="font-semibold">
          {formatCount(video.viewCount, "view")} · {timeAgo(video.createdAt)}
        </p>
        {video.description && <p className="mt-2 whitespace-pre-wrap">{video.description}</p>}
      </div>

      {playlist && <PlaylistQueue detail={playlist} currentVideoId={video.id} />}

      <CommentSection videoId={video.id} commentCount={video.commentCount} />
    </div>
  );
}

/** The subscribe button needs the channel's subscriber count, which lives on the channel endpoint. */
function ChannelSubscribe({ video }: { video: VideoDetail }) {
  const { data } = useQuery({
    queryKey: ["/api/channels", video.channel.handle],
    queryFn: () =>
      apiFetch<{ channel: { subscriberCount: number }; owner: { id: string } }>(
        `/api/channels/${video.channel.handle}`,
      ),
  });
  if (!data) return null;
  return (
    <SubscribeButton
      channelId={video.channel.id}
      ownerId={data.owner.id}
      initialSubscribed={video.subscribedToChannel}
      initialCount={data.channel.subscriberCount}
    />
  );
}
