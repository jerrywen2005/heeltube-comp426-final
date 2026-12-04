"use client";

/**
 * Comments under a video. Top-level comments load newest first; each one can
 * expand its replies (one level deep, matching the API). Authors show their
 * badge in the video's channel, so a TA's answer stands out.
 */

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Comment } from "@/server/models/responses";
import { apiFetch, withQuery } from "@/utils/api/client";
import { PAGE_SIZE, useMe } from "@/utils/api/hooks";
import { timeAgo } from "@/utils/format";
import { BadgePill } from "./badge-pill";
import UserAvatar from "./user-avatar";

type CommentList = { comments: Comment[] };

const commentsKey = (videoId: string, parentId?: string) =>
  ["/api/videos", videoId, "comments", parentId ?? "top"] as const;

function CommentForm({
  videoId,
  parentId,
  onDone,
}: {
  videoId: string;
  parentId?: string;
  onDone?: () => void;
}) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const post = useMutation({
    mutationFn: () =>
      apiFetch(`/api/videos/${videoId}/comments`, { method: "POST", body: { body, parentId } }),
    onSuccess: () => {
      setBody("");
      // Refresh this thread and the parent (its reply count changed).
      queryClient.invalidateQueries({ queryKey: ["/api/videos", videoId] });
      onDone?.();
    },
  });

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        post.mutate();
      }}
    >
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={parentId ? "Add a reply…" : "Add a comment…"}
        maxLength={2000}
      />
      {post.error && <p className="text-destructive text-sm">{post.error.message}</p>}
      <Button type="submit" className="self-end" disabled={!body.trim() || post.isPending}>
        {parentId ? "Reply" : "Comment"}
      </Button>
    </form>
  );
}

function CommentItem({ comment, videoId }: { comment: Comment; videoId: string }) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const [showReplies, setShowReplies] = useState(false);
  const [replying, setReplying] = useState(false);

  const replies = useQuery({
    queryKey: commentsKey(videoId, comment.id),
    enabled: showReplies,
    queryFn: () =>
      apiFetch<CommentList>(
        withQuery(`/api/videos/${videoId}/comments`, { parentId: comment.id, limit: 50 }),
      ),
  });

  const remove = useMutation({
    mutationFn: () => apiFetch(`/api/comments/${comment.id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/videos", videoId] }),
  });

  return (
    <div className="flex gap-3">
      <UserAvatar name={comment.author.displayName} url={comment.author.avatarUrl} />
      <div className="flex flex-1 flex-col gap-1">
        <p className="flex items-center gap-2 text-sm">
          <Link href={`/c/${comment.author.username}`} className="font-semibold">
            @{comment.author.username}
          </Link>
          <BadgePill badge={comment.author.badge} />
          <span className="text-muted-foreground">{timeAgo(comment.createdAt)}</span>
        </p>
        <p className="whitespace-pre-wrap">{comment.body}</p>
        <div className="flex gap-2">
          {me && !comment.parentId && (
            <Button variant="ghost" size="sm" onClick={() => setReplying(!replying)}>
              Reply
            </Button>
          )}
          {me?.profile.id === comment.author.id && (
            <Button variant="ghost" size="sm" onClick={() => remove.mutate()}>
              Delete
            </Button>
          )}
          {comment.replyCount > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setShowReplies(!showReplies)}>
              {showReplies ? "Hide" : "View"} {comment.replyCount}{" "}
              {comment.replyCount === 1 ? "reply" : "replies"}
            </Button>
          )}
        </div>
        {replying && (
          <CommentForm
            videoId={videoId}
            parentId={comment.id}
            onDone={() => {
              setReplying(false);
              setShowReplies(true);
            }}
          />
        )}
        {showReplies && (
          <div className="mt-2 flex flex-col gap-4">
            {replies.data?.comments.map((reply) => (
              <CommentItem key={reply.id} comment={reply} videoId={videoId} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CommentSection({
  videoId,
  commentCount,
}: {
  videoId: string;
  commentCount: number;
}) {
  const { data: me } = useMe();
  const comments = useInfiniteQuery({
    queryKey: commentsKey(videoId),
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      apiFetch<CommentList>(
        withQuery(`/api/videos/${videoId}/comments`, { limit: PAGE_SIZE, offset: pageParam }),
      ),
    getNextPageParam: (last, pages) =>
      last.comments.length < PAGE_SIZE ? undefined : pages.length * PAGE_SIZE,
  });

  return (
    <section className="flex flex-col gap-6">
      <h2 className="text-lg font-bold">{commentCount} comments</h2>
      {me ? (
        <CommentForm videoId={videoId} />
      ) : (
        <p className="text-muted-foreground text-sm">
          <Link href="/login" className="underline">Log in</Link> to comment.
        </p>
      )}
      {comments.data?.pages
        .flatMap((page) => page.comments)
        .map((comment) => (
          <CommentItem key={comment.id} comment={comment} videoId={videoId} />
        ))}
      {comments.hasNextPage && (
        <Button variant="secondary" onClick={() => comments.fetchNextPage()}>
          Show more comments
        </Button>
      )}
    </section>
  );
}
