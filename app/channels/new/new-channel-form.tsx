"use client";

/**
 * Create an org channel for a club, class, or organization. The creator
 * becomes its owner (and, for a class, gets the Teacher badge) and can then
 * add members from the channel's Members tab.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Channel, OrgKind } from "@/server/models/responses";
import { apiFetch } from "@/utils/api/client";

const KINDS: { value: OrgKind; label: string; hint: string }[] = [
  { value: "class", label: "Class", hint: "You get the Teacher badge and can name TAs." },
  { value: "club", label: "Club", hint: "You can name Officers." },
  { value: "organization", label: "Organization", hint: "You can name Officers." },
];

export default function NewChannelForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [orgKind, setOrgKind] = useState<OrgKind>("class");
  const [description, setDescription] = useState("");

  const create = useMutation({
    mutationFn: () =>
      apiFetch<{ channel: Channel }>("/api/channels", {
        method: "POST",
        body: { name, handle, orgKind, description: description || null },
      }),
    onSuccess: ({ channel }) => {
      // The new channel shows up in the sidebar and the upload picker.
      queryClient.invalidateQueries({ queryKey: ["/api/me"] });
      queryClient.invalidateQueries({ queryKey: ["/api/me/channels"] });
      // The creator's profile now lists them as this channel's owner.
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      router.push(`/c/${channel.handle}`);
    },
  });

  return (
    <form
      className="mx-auto flex max-w-xl flex-col gap-5 pt-6"
      onSubmit={(e) => {
        e.preventDefault();
        create.mutate();
      }}
    >
      <h1 className="text-2xl font-bold">Create a channel</h1>
      <p className="text-muted-foreground -mt-3 text-sm">
        A shared channel for a class, club, or organization. Members you add can post to it.
      </p>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Type</legend>
        {KINDS.map((kind) => (
          <label key={kind.value} className="flex items-start gap-2 text-sm">
            <input
              type="radio"
              name="orgKind"
              className="mt-1"
              checked={orgKind === kind.value}
              onChange={() => setOrgKind(kind.value)}
            />
            <span>
              <span className="font-semibold">{kind.label}</span>{" "}
              <span className="text-muted-foreground">{kind.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="grid gap-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="COMP 426: Modern Web Programming"
          required
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="handle">Handle</Label>
        <Input
          id="handle"
          value={handle}
          onChange={(e) => setHandle(e.target.value.toLowerCase())}
          placeholder="comp426"
          required
        />
        <p className="text-muted-foreground text-xs">
          3–30 lowercase letters, numbers or _. Channel URL: /c/{handle || "handle"}
        </p>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
          rows={4}
        />
      </div>

      {create.error && <p className="text-destructive text-sm">{create.error.message}</p>}
      <Button type="submit" disabled={create.isPending || !name.trim() || !handle}>
        {create.isPending ? "Creating…" : "Create channel"}
      </Button>
    </form>
  );
}
