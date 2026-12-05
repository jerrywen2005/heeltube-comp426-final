"use client";

/**
 * Playlists tab of a channel page. Anyone can browse; channel members can
 * create a playlist here and then fill it from the playlist's own page.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ListVideo } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MemberRole, Playlist } from "@/server/models/responses";
import { apiFetch } from "@/utils/api/client";
import { formatCount } from "@/utils/format";
import Loading from "./loading";

export default function ChannelPlaylists({
  channelId,
  myRole,
}: {
  channelId: string;
  myRole: MemberRole | null;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const key = ["/api/channels", channelId, "playlists"];

  const { data, isLoading } = useQuery({
    queryKey: key,
    queryFn: () => apiFetch<{ playlists: Playlist[] }>(`/api/channels/${channelId}/playlists`),
  });

  const create = useMutation({
    mutationFn: () =>
      apiFetch<{ playlist: Playlist }>("/api/playlists", {
        method: "POST",
        body: { channelId, title },
      }),
    onSuccess: ({ playlist }) => {
      queryClient.invalidateQueries({ queryKey: key });
      // Go straight to the new playlist so the member can add videos.
      router.push(`/playlist/${playlist.id}`);
    },
  });

  return (
    <div className="flex flex-col gap-6">
      {myRole && (
        <form
          className="flex max-w-md gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate();
          }}
        >
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={100}
            placeholder="New playlist title"
          />
          <Button type="submit" disabled={!title.trim() || create.isPending}>
            Create
          </Button>
        </form>
      )}
      {create.error && <p className="text-destructive text-sm">{create.error.message}</p>}

      {isLoading && <Loading />}
      {data?.playlists.length === 0 && <p className="text-muted-foreground">No playlists yet.</p>}
      <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {data?.playlists.map((playlist) => (
          <Link key={playlist.id} href={`/playlist/${playlist.id}`} className="flex flex-col gap-2">
            <div className="bg-muted relative aspect-video overflow-hidden rounded-xl">
              {playlist.thumbnailUrl && (
                <Image
                  src={playlist.thumbnailUrl}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                />
              )}
              <span className="absolute right-2 bottom-2 flex items-center gap-1 rounded bg-black/80 px-1 text-xs text-white">
                <ListVideo className="size-3" /> {formatCount(playlist.videoCount, "video")}
              </span>
            </div>
            <span className="font-semibold">{playlist.title}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
