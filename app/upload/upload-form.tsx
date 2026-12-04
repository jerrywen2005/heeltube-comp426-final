"use client";

/**
 * Upload flow: pick a channel you can post to, a video, and an optional
 * thumbnail. Files go straight to Storage (see utils/supabase/storage.ts);
 * then the video's details are saved with POST /api/videos.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Channel, Video } from "@/server/models/responses";
import { apiFetch } from "@/utils/api/client";
import { readVideoDuration, uploadFile } from "@/utils/supabase/storage";

function Form() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const preselected = useSearchParams().get("channel");

  const { data } = useQuery({
    queryKey: ["/api/me/channels"],
    queryFn: () => apiFetch<{ channels: Channel[] }>("/api/me/channels"),
  });
  const channels = data?.channels ?? [];

  const [channelId, setChannelId] = useState<string | null>(preselected);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [step, setStep] = useState("");

  const selectedChannel = channelId ?? channels[0]?.id;

  const publish = useMutation({
    mutationFn: async () => {
      if (!videoFile || !selectedChannel) throw new Error("Choose a channel and a video.");
      setStep("Uploading video…");
      const [videoPath, durationSeconds] = await Promise.all([
        uploadFile("videos", videoFile),
        readVideoDuration(videoFile),
      ]);
      setStep("Uploading thumbnail…");
      const thumbnailPath = thumbnailFile ? await uploadFile("thumbnails", thumbnailFile) : null;
      setStep("Publishing…");
      return apiFetch<{ video: Video }>("/api/videos", {
        method: "POST",
        body: {
          channelId: selectedChannel,
          title,
          description: description || null,
          videoPath,
          thumbnailPath,
          durationSeconds,
        },
      });
    },
    onSuccess: ({ video }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/videos"] });
      router.push(`/watch/${video.id}`);
    },
    onSettled: () => setStep(""),
  });

  return (
    <form
      className="mx-auto flex max-w-xl flex-col gap-5 pt-6"
      onSubmit={(e) => {
        e.preventDefault();
        publish.mutate();
      }}
    >
      <h1 className="text-2xl font-bold">Upload a video</h1>

      <div className="grid gap-2">
        <Label htmlFor="channel">Channel</Label>
        <select
          id="channel"
          className="border-input bg-background h-9 rounded-md border px-3 text-sm"
          value={selectedChannel ?? ""}
          onChange={(e) => setChannelId(e.target.value)}
        >
          {channels.map((channel) => (
            <option key={channel.id} value={channel.id}>
              {channel.type === "personal" ? `${channel.name} (personal)` : channel.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="video">Video file (max 50 MB)</Label>
        <Input id="video" type="file" accept="video/*" required onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="thumbnail">Thumbnail (optional)</Label>
        <Input id="thumbnail" type="file" accept="image/*" onChange={(e) => setThumbnailFile(e.target.files?.[0] ?? null)} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows={5} />
      </div>

      {publish.error && <p className="text-destructive text-sm">{publish.error.message}</p>}
      <Button type="submit" disabled={publish.isPending || !videoFile || !title}>
        {publish.isPending ? step || "Working…" : "Publish"}
      </Button>
    </form>
  );
}

export default function UploadForm() {
  // useSearchParams needs a Suspense boundary in the App Router.
  return (
    <Suspense>
      <Form />
    </Suspense>
  );
}
