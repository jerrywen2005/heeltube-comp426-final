"use client";

/**
 * Badges and roles shown in a channel page's header.
 *
 * - Personal channel: every org channel this person owns or holds a badge
 *   in, so a profile shows "Teacher · COMP 426" or "Owner · UNC Video Club".
 * - Org channel: who runs it, meaning the owner and every member with a badge.
 */

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { Member, UserProfile } from "@/server/models/responses";
import { apiFetch } from "@/utils/api/client";
import { BadgePill, OrgKindLabel, OwnerPill } from "./badge-pill";
import UserAvatar from "./user-avatar";

const chip =
  "bg-secondary text-secondary-foreground hover:bg-accent flex items-center gap-2 rounded-full py-1 pr-3 pl-1.5 text-sm transition-colors";

export function ProfileRoles({ username }: { username: string }) {
  const { data } = useQuery({
    queryKey: ["/api/users", username],
    queryFn: () => apiFetch<UserProfile>(`/api/users/${username}`),
  });

  const roles = data?.roles ?? [];
  if (roles.length === 0) return null;

  return (
    <RoleRow title="Badges & roles">
      {roles.map(({ channel, role, badge }) => (
        <Link key={channel.id} href={`/c/${channel.handle}`} className={chip}>
          {role === "owner" && <OwnerPill />}
          <BadgePill badge={badge} />
          <span className="max-w-48 truncate">{channel.name}</span>
          <OrgKindLabel orgKind={channel.orgKind} />
        </Link>
      ))}
    </RoleRow>
  );
}

export function ChannelLeaders({ channelId }: { channelId: string }) {
  // Same query key as the Members tab, so a badge granted there shows up
  // here without a reload.
  const { data } = useQuery({
    queryKey: ["/api/channels", channelId, "members"],
    queryFn: () => apiFetch<{ members: Member[] }>(`/api/channels/${channelId}/members`),
  });

  const leaders = (data?.members ?? [])
    .filter((m) => m.role === "owner" || m.badge)
    .sort((a, b) => Number(b.role === "owner") - Number(a.role === "owner"));
  if (leaders.length === 0) return null;

  return (
    <RoleRow title="Leadership">
      {leaders.map(({ user, role, badge }) => (
        // A personal channel's handle is its owner's username.
        <Link key={user.id} href={`/c/${user.username}`} className={chip}>
          <UserAvatar name={user.displayName} url={user.avatarUrl} className="size-6 text-[10px]" />
          <span className="max-w-48 truncate">{user.displayName}</span>
          {role === "owner" && <OwnerPill />}
          <BadgePill badge={badge} />
        </Link>
      ))}
    </RoleRow>
  );
}

function RoleRow({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-3 flex flex-col gap-2">
      <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
