"use client";

/**
 * Search results for /search?q=... (the header's search box lands here).
 * Public. "Subscribed only" narrows results to channels the user follows,
 * so it is only offered when logged in (the API answers 401 otherwise).
 *
 * The query and filter live in the URL so results can be shared and the
 * back button works.
 */

import { useQuery } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import ChannelRow from "@/components/channel-row";
import Loading from "@/components/loading";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import VideoGrid from "@/components/video-grid";
import type { SearchResults } from "@/server/models/responses";
import { apiFetch, withQuery } from "@/utils/api/client";
import { useMe, useVideoFeed } from "@/utils/api/hooks";

function Results() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { data: me } = useMe();

  const q = params.get("q")?.trim() ?? "";
  // Ignore the filter for logged-out visitors instead of showing a 401.
  const subscribedOnly = Boolean(me) && params.get("subscribed") === "1";

  const videos = useVideoFeed("/api/search", { q, type: "videos", subscribedOnly }, q !== "");
  // Channels are few, so one page of the maximum size is enough.
  const channels = useQuery({
    queryKey: ["/api/search", q, "channels", subscribedOnly],
    enabled: q !== "",
    queryFn: () =>
      apiFetch<SearchResults>(
        withQuery("/api/search", { q, type: "channels", subscribedOnly, limit: 50 }),
      ),
  });

  const setSubscribedOnly = (on: boolean) => {
    const next = new URLSearchParams(params);
    if (on) next.set("subscribed", "1");
    else next.delete("subscribed");
    router.replace(`${pathname}?${next}`);
  };

  if (!q) {
    return <p className="text-muted-foreground p-6">Type something in the search bar above.</p>;
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Results for “{q}”</h1>
        {me && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={subscribedOnly}
              onChange={(e) => setSubscribedOnly(e.target.checked)}
            />
            Subscribed only
          </label>
        )}
      </div>

      <Tabs defaultValue="videos">
        <TabsList>
          <TabsTrigger value="videos">Videos</TabsTrigger>
          <TabsTrigger value="channels">
            Channels{channels.data ? ` (${channels.data.channels.length})` : ""}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="videos" className="pt-4">
          <VideoGrid feed={videos} emptyMessage="No videos match your search." />
        </TabsContent>
        <TabsContent value="channels" className="flex flex-col gap-1 pt-4">
          {channels.isLoading && <Loading />}
          {channels.error && <p className="text-destructive">{channels.error.message}</p>}
          {channels.data?.channels.length === 0 && (
            <p className="text-muted-foreground p-6">No channels match your search.</p>
          )}
          {channels.data?.channels.map((channel) => (
            <ChannelRow key={channel.id} channel={channel} />
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function SearchPage() {
  // useSearchParams needs a Suspense boundary in the App Router.
  return (
    <Suspense fallback={<Loading />}>
      <Results />
    </Suspense>
  );
}
