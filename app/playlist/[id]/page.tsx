"use client";

/**
 * Playlist page: the videos in order, with Play all. Public.
 * Members of the playlist's channel can also rename it, delete it, and add
 * or remove videos. Playlists only hold their own channel's videos (the API
 * enforces this), so the "Add a video" picker lists that channel's uploads.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Play, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import Loading from "@/components/loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Playlist, Video } from "@/server/models/responses";
import { apiFetch, withQuery } from "@/utils/api/client";
import { type PlaylistDetail, useMyRole, usePlaylist } from "@/utils/api/hooks";
import { formatCount, formatDuration } from "@/utils/format";

export default function PlaylistPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, isLoading } = usePlaylist(id);
  const canEdit = useMyRole(data?.channel.id) !== null;

  if (isLoading) return <Loading />;
  if (error || !data) return <p className="p-6">{error?.message ?? "Playlist not found."}</p>;

  const { playlist, channel, videos } = data;
  const first = videos[0]?.video;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 pt-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{playlist.title}</h1>
          <p className="text-muted-foreground text-sm">
            <Link href={`/c/${channel.handle}`} className="hover:underline">
              {channel.name}
            </Link>{" "}
            · {formatCount(playlist.videoCount, "video")}
          </p>
          {playlist.description && (
            <p className="mt-2 text-sm whitespace-pre-wrap">{playlist.description}</p>
          )}
        </div>
        {first && (
          <Button asChild>
            <Link href={`/watch/${first.id}?list=${playlist.id}`}>
              <Play /> Play all
            </Link>
          </Button>
        )}
      </div>

      {canEdit && <PlaylistEditor detail={data} />}

      {videos.length === 0 && (
        <p className="text-muted-foreground">This playlist is empty.</p>
      )}
      <ol className="flex flex-col gap-2">
        {videos.map(({ video }, i) => (
          <PlaylistRow
            key={video.id}
            index={i}
            video={video}
            playlistId={playlist.id}
            canEdit={canEdit}
          />
        ))}
      </ol>
    </div>
  );
}

function PlaylistRow({
  index,
  video,
  playlistId,
  canEdit,
}: {
  index: number;
  video: Video;
  playlistId: string;
  canEdit: boolean;
}) {
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () =>
      apiFetch(`/api/playlists/${playlistId}/videos/${video.id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/playlists", playlistId] }),
  });
  const duration = formatDuration(video.durationSeconds);

  return (
    <li className="hover:bg-muted flex items-center gap-3 rounded-xl p-2">
      <span className="text-muted-foreground w-6 text-center text-sm">{index + 1}</span>
      <Link
        href={`/watch/${video.id}?list=${playlistId}`}
        className="bg-muted relative aspect-video w-40 shrink-0 overflow-hidden rounded-lg"
      >
        {video.thumbnailUrl && (
          <Image src={video.thumbnailUrl} alt="" fill sizes="160px" className="object-cover" />
        )}
        {duration && (
          <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1 text-xs text-white">
            {duration}
          </span>
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/watch/${video.id}?list=${playlistId}`} className="line-clamp-2 font-semibold">
          {video.title}
        </Link>
        <p className="text-muted-foreground text-sm">
          {video.uploader.displayName} · {formatCount(video.viewCount, "view")}
        </p>
      </div>
      {canEdit && (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Remove from playlist"
          disabled={remove.isPending}
          onClick={() => remove.mutate()}
        >
          <Trash2 />
        </Button>
      )}
    </li>
  );
}

/** Member-only controls: add a video, edit details, delete the playlist. */
function PlaylistEditor({ detail }: { detail: PlaylistDetail }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { playlist, channel, videos } = detail;
  const playlistKey = ["/api/playlists", playlist.id];
  const channelPlaylistsKey = ["/api/channels", channel.id, "playlists"];

  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(playlist.title);
  const [description, setDescription] = useState(playlist.description ?? "");
  const [videoId, setVideoId] = useState("");

  // The API caps a page at 50; enough for a class or club channel.
  const { data: channelVideos } = useQuery({
    queryKey: ["/api/channels", channel.id, "videos", "all"],
    queryFn: () =>
      apiFetch<{ videos: Video[] }>(
        withQuery(`/api/channels/${channel.id}/videos`, { limit: 50 }),
      ),
  });
  const inPlaylist = new Set(videos.map((item) => item.video.id));
  const addable = channelVideos?.videos.filter((video) => !inPlaylist.has(video.id)) ?? [];

  const add = useMutation({
    mutationFn: () =>
      apiFetch(`/api/playlists/${playlist.id}/videos`, { method: "POST", body: { videoId } }),
    onSuccess: () => {
      setVideoId("");
      queryClient.invalidateQueries({ queryKey: playlistKey });
      queryClient.invalidateQueries({ queryKey: channelPlaylistsKey });
    },
  });

  const update = useMutation({
    mutationFn: () =>
      apiFetch<{ playlist: Playlist }>(`/api/playlists/${playlist.id}`, {
        method: "PATCH",
        body: { title, description: description || null },
      }),
    onSuccess: () => {
      setEditing(false);
      queryClient.invalidateQueries({ queryKey: playlistKey });
      queryClient.invalidateQueries({ queryKey: channelPlaylistsKey });
    },
  });

  const remove = useMutation({
    mutationFn: () => apiFetch(`/api/playlists/${playlist.id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: channelPlaylistsKey });
      router.push(`/c/${channel.handle}`);
    },
  });

  const error = add.error ?? update.error ?? remove.error;

  return (
    <div className="bg-muted/40 flex flex-col gap-3 rounded-xl border p-4">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate();
        }}
      >
        <select
          aria-label="Video to add"
          className="border-input bg-background h-9 min-w-0 flex-1 rounded-md border px-3 text-sm"
          value={videoId}
          onChange={(e) => setVideoId(e.target.value)}
        >
          <option value="">
            {addable.length ? "Add a video from this channel…" : "All of this channel's videos are here"}
          </option>
          {addable.map((video) => (
            <option key={video.id} value={video.id}>
              {video.title}
            </option>
          ))}
        </select>
        <Button type="submit" disabled={!videoId || add.isPending}>
          Add
        </Button>
      </form>

      {editing ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            update.mutate();
          }}
        >
          <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required />
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={1000}
            rows={3}
            placeholder="Description"
          />
          <div className="flex gap-2">
            <Button type="submit" disabled={update.isPending || !title.trim()}>
              Save
            </Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setEditing(true)}>
            Edit details
          </Button>
          <Button
            variant="ghost"
            disabled={remove.isPending}
            onClick={() => confirm("Delete this playlist? Its videos stay on the channel.") && remove.mutate()}
          >
            <Trash2 /> Delete playlist
          </Button>
        </div>
      )}

      {error && <p className="text-destructive text-sm">{error.message}</p>}
    </div>
  );
}
