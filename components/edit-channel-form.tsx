"use client";

/**
 * Owner-only form on the channel page for name, description, avatar, and
 * banner. A personal channel's name and avatar come from the owner's profile
 * (PATCH /api/me keeps them in sync), so for those only the description and
 * banner are editable here.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Channel } from "@/server/models/responses";
import { apiFetch } from "@/utils/api/client";
import { uploadFile } from "@/utils/supabase/storage";

export default function EditChannelForm({
  channel,
  onDone,
}: {
  channel: Channel;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const isPersonal = channel.type === "personal";
  const [name, setName] = useState(channel.name);
  const [description, setDescription] = useState(channel.description ?? "");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      const [avatarPath, bannerPath] = await Promise.all([
        avatarFile ? uploadFile("avatars", avatarFile) : undefined,
        bannerFile ? uploadFile("banners", bannerFile) : undefined,
      ]);
      return apiFetch(`/api/channels/${channel.id}`, {
        method: "PATCH",
        body: {
          name: isPersonal ? undefined : name,
          description: description || null,
          avatarPath,
          bannerPath,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/channels", channel.handle] });
      queryClient.invalidateQueries({ queryKey: ["/api/me"] });
      onDone();
    },
  });

  return (
    <form
      className="bg-muted/40 flex max-w-xl flex-col gap-4 rounded-xl border p-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <h2 className="font-semibold">Edit channel</h2>

      {isPersonal ? (
        <p className="text-muted-foreground text-sm">
          Your channel uses your profile&apos;s name and photo. Change them in{" "}
          <Link href="/settings/profile" className="underline">
            Settings
          </Link>
          .
        </p>
      ) : (
        <>
          <div className="grid gap-2">
            <Label htmlFor="channel-name">Name</Label>
            <Input
              id="channel-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="channel-avatar">Icon (max 2 MB)</Label>
            <Input
              id="channel-avatar"
              type="file"
              accept="image/*"
              onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)}
            />
          </div>
        </>
      )}

      <div className="grid gap-2">
        <Label htmlFor="channel-description">Description</Label>
        <Textarea
          id="channel-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
          rows={3}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="channel-banner">Banner (wide image, max 5 MB)</Label>
        <Input
          id="channel-banner"
          type="file"
          accept="image/*"
          onChange={(e) => setBannerFile(e.target.files?.[0] ?? null)}
        />
      </div>

      {save.error && <p className="text-destructive text-sm">{save.error.message}</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={save.isPending || !name.trim()}>
          {save.isPending ? "Saving…" : "Save"}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
