"use client";

/**
 * Members tab of an org channel. Everyone sees members and their badges.
 * The owner can add members by username, give or remove badges, and remove
 * members; a member can leave. Badge choices depend on the channel kind:
 * TA in classes, Officer in clubs and organizations.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Channel, Member, MemberRole } from "@/server/models/responses";
import { apiFetch } from "@/utils/api/client";
import { useMe } from "@/utils/api/hooks";
import { BadgePill } from "./badge-pill";
import UserAvatar from "./user-avatar";

export default function ChannelMembers({
  channel,
  myRole,
}: {
  channel: Channel;
  myRole: MemberRole | null;
}) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const [username, setUsername] = useState("");
  const membersKey = ["/api/channels", channel.id, "members"];
  const isOwner = myRole === "owner";
  const grantable = channel.orgKind === "class" ? "ta" : "officer";

  const { data } = useQuery({
    queryKey: membersKey,
    queryFn: () => apiFetch<{ members: Member[] }>(`/api/channels/${channel.id}/members`),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: membersKey });
    queryClient.invalidateQueries({ queryKey: ["/api/me"] });
    // Profiles list a person's badges and roles, so a badge change shows there too.
    queryClient.invalidateQueries({ queryKey: ["/api/users"] });
  };

  const add = useMutation({
    mutationFn: () =>
      apiFetch(`/api/channels/${channel.id}/members`, { method: "POST", body: { username } }),
    onSuccess: () => {
      setUsername("");
      refresh();
    },
  });

  const setBadge = useMutation({
    mutationFn: ({ userId, badge }: { userId: string; badge: string | null }) =>
      apiFetch(`/api/channels/${channel.id}/members/${userId}`, {
        method: "PATCH",
        body: { badge },
      }),
    onSuccess: refresh,
  });

  const remove = useMutation({
    mutationFn: (userId: string) =>
      apiFetch(`/api/channels/${channel.id}/members/${userId}`, { method: "DELETE" }),
    onSuccess: refresh,
  });

  const error = add.error ?? setBadge.error ?? remove.error;

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      {isOwner && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            add.mutate();
          }}
        >
          <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Add member by username" />
          <Button type="submit" disabled={!username || add.isPending}>
            Add
          </Button>
        </form>
      )}
      {error && <p className="text-destructive text-sm">{error.message}</p>}

      {data?.members.map((member) => {
        const isSelf = member.user.id === me?.profile.id;
        const isMemberRow = member.role === "member";
        return (
          <div key={member.user.id} className="flex items-center justify-between gap-3">
            <Link href={`/c/${member.user.username}`} className="flex items-center gap-3">
              <UserAvatar name={member.user.displayName} url={member.user.avatarUrl} />
              <span className="font-semibold">{member.user.displayName}</span>
              <BadgePill badge={member.badge} />
              {member.role === "owner" && <span className="text-muted-foreground text-xs">Owner</span>}
            </Link>
            <div className="flex gap-2">
              {isOwner && isMemberRow && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setBadge.mutate({
                      userId: member.user.id,
                      badge: member.badge ? null : grantable,
                    })
                  }
                >
                  {member.badge ? "Remove badge" : `Make ${grantable === "ta" ? "TA" : "Officer"}`}
                </Button>
              )}
              {isMemberRow && (isOwner || isSelf) && (
                <Button variant="ghost" size="sm" onClick={() => remove.mutate(member.user.id)}>
                  {isSelf ? "Leave" : "Remove"}
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
