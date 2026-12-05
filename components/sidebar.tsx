"use client";

/**
 * Left navigation: the feeds, then the channels you belong to, then the
 * channels you subscribe to. Logged-out visitors only see Home.
 *
 * Hidden on small screens for now; the header stays usable there.
 */

import { useQuery } from "@tanstack/react-query";
import { Home, Plus, Rss } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Channel } from "@/server/models/responses";
import { apiFetch } from "@/utils/api/client";
import { useMe } from "@/utils/api/hooks";
import { cn } from "@/utils/cn";
import { BadgePill } from "./badge-pill";
import UserAvatar from "./user-avatar";

export default function Sidebar() {
  const pathname = usePathname();
  const { data: me } = useMe();
  const { data: subscriptions } = useQuery({
    queryKey: ["/api/me/subscriptions"],
    enabled: Boolean(me),
    queryFn: () => apiFetch<{ channels: Channel[] }>("/api/me/subscriptions"),
  });

  const item = (href: string) =>
    cn(
      "hover:bg-sidebar-accent/60 flex items-center gap-3 rounded-lg border-l-4 border-transparent px-3 py-2 text-sm transition-colors",
      // The current page gets a light-blue fill and a Carolina blue edge.
      pathname === href &&
        "bg-sidebar-accent text-sidebar-accent-foreground border-carolina font-semibold",
    );

  return (
    // Sticks below the header (69px: 4px stripe + 64px bar + 1px border) and
    // scrolls on its own, so it stays put while the page scrolls.
    <nav className="bg-sidebar text-sidebar-foreground border-sidebar-border sticky top-[69px] hidden h-[calc(100dvh-69px)] w-60 shrink-0 flex-col gap-1 overflow-y-auto border-r px-2 pt-3 pb-6 md:flex">
      <Link href="/" className={item("/")}>
        <Home className="size-5" /> Home
      </Link>
      {me && (
        <Link href="/feed/subscriptions" className={item("/feed/subscriptions")}>
          <Rss className="size-5" /> Subscriptions
        </Link>
      )}

      {me && (
        <Section title="Your channels">
          <ChannelLink channel={me.personalChannel} className={item(`/c/${me.personalChannel.handle}`)} />
          {me.memberships.map(({ channel, badge }) => (
            <ChannelLink key={channel.id} channel={channel} className={item(`/c/${channel.handle}`)}>
              <BadgePill badge={badge} />
            </ChannelLink>
          ))}
          <Link href="/channels/new" className={item("/channels/new")}>
            <Plus className="size-5" /> Create channel
          </Link>
        </Section>
      )}

      {me && (
        <Section title="Subscribed">
          {subscriptions?.channels.length === 0 && (
            <p className="text-muted-foreground px-3 text-xs">No subscriptions yet.</p>
          )}
          {subscriptions?.channels.map((channel) => (
            <ChannelLink key={channel.id} channel={channel} className={item(`/c/${channel.handle}`)} />
          ))}
        </Section>
      )}
    </nav>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-3 flex flex-col gap-1 border-t pt-3">
      <p className="text-muted-foreground px-3 pb-1 text-xs font-semibold uppercase">{title}</p>
      {children}
    </div>
  );
}

function ChannelLink({
  channel,
  className,
  children,
}: {
  channel: Channel;
  className: string;
  children?: React.ReactNode;
}) {
  return (
    <Link href={`/c/${channel.handle}`} className={className}>
      <UserAvatar name={channel.name} url={channel.avatarUrl} className="size-6" />
      <span className="truncate">{channel.name}</span>
      {children}
    </Link>
  );
}
