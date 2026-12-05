"use client";

/**
 * Edit display name, bio, and avatar. The avatar goes straight to Storage
 * first (uploadFile), then PATCH /api/me saves its path. The API also copies
 * the name and avatar onto the user's personal channel.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import Loading from "@/components/loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import UserAvatar from "@/components/user-avatar";
import { apiFetch } from "@/utils/api/client";
import { type Me, useMe } from "@/utils/api/hooks";
import { uploadFile } from "@/utils/supabase/storage";

export default function ProfileForm() {
  const { data: me } = useMe();
  // The form starts from the saved profile, so wait for it.
  if (!me) return <Loading />;
  return <Form me={me} />;
}

function Form({ me }: { me: Me }) {
  const queryClient = useQueryClient();
  const [displayName, setDisplayName] = useState(me.profile.displayName);
  const [bio, setBio] = useState(me.profile.bio ?? "");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      const avatarPath = avatarFile ? await uploadFile("avatars", avatarFile) : undefined;
      return apiFetch("/api/me", {
        method: "PATCH",
        body: { displayName, bio: bio || null, avatarPath },
      });
    },
    onSuccess: () => {
      setAvatarFile(null);
      setPreview(null);
      // Names and avatars appear on cards, channels, and comments everywhere.
      queryClient.invalidateQueries();
    },
  });

  return (
    <form
      className="mx-auto flex max-w-xl flex-col gap-5 pt-6"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <h1 className="text-2xl font-bold">Your profile</h1>
      <p className="text-muted-foreground -mt-3 text-sm">
        @{me.profile.username}. Your name and photo also appear on your channel.
      </p>

      <div className="flex items-center gap-4">
        <UserAvatar
          name={displayName || me.profile.displayName}
          url={preview ?? me.profile.avatarUrl}
          className="size-20"
        />
        <div className="grid flex-1 gap-2">
          <Label htmlFor="avatar">Photo (max 2 MB)</Label>
          <Input
            id="avatar"
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              setAvatarFile(file);
              setPreview(file ? URL.createObjectURL(file) : null);
            }}
          />
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="displayName">Display name</Label>
        <Input
          id="displayName"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={50}
          required
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="bio">Bio</Label>
        <Textarea
          id="bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={500}
          rows={4}
          placeholder="Major, class year, what you post about…"
        />
      </div>

      {save.error && <p className="text-destructive text-sm">{save.error.message}</p>}
      {save.isSuccess && <p className="text-sm">Saved.</p>}
      <Button type="submit" disabled={save.isPending || !displayName.trim()}>
        {save.isPending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
