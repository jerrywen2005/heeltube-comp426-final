"use client";

/**
 * Subscribe / Unsubscribe toggle. Logged-out users are sent to /login.
 * After a toggle, the subscriptions list and feed are refetched so the
 * sidebar and Subscriptions page stay in sync.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/utils/api/client";
import { useMe } from "@/utils/api/hooks";
import { formatCount } from "@/utils/format";

type Result = { subscribed: boolean; subscriberCount: number };

export default function SubscribeButton({
  channelId,
  ownerId,
  initialSubscribed,
  initialCount,
}: {
  channelId: string;
  ownerId: string;
  initialSubscribed: boolean;
  initialCount: number;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const [state, setState] = useState<Result>({
    subscribed: initialSubscribed,
    subscriberCount: initialCount,
  });

  const toggle = useMutation({
    mutationFn: () =>
      apiFetch<Result>(`/api/channels/${channelId}/subscribe`, {
        method: state.subscribed ? "DELETE" : "POST",
      }),
    onSuccess: (result) => {
      setState(result);
      queryClient.invalidateQueries({ queryKey: ["/api/me/subscriptions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/feed/subscriptions"] });
    },
  });

  const isOwnChannel = me?.profile.id === ownerId;

  return (
    <div className="flex items-center gap-3">
      <span className="text-muted-foreground text-sm">
        {formatCount(state.subscriberCount, "subscriber")}
      </span>
      {!isOwnChannel && (
        <Button
          variant={state.subscribed ? "secondary" : "default"}
          disabled={toggle.isPending}
          onClick={() => (me ? toggle.mutate() : router.push("/login"))}
        >
          {state.subscribed ? "Subscribed" : "Subscribe"}
        </Button>
      )}
    </div>
  );
}
