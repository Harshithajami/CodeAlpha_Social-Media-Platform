import { Link, getRouteApi } from "@tanstack/react-router";
import { formatDistanceToNowStrict } from "date-fns";
import { Heart, MessageCircle, Trash2 } from "lucide-react";

import { UserAvatar } from "@/components/brand";
import { useSocialMutation } from "@/hooks/use-social-mutation";
import { deletePost, setLike, type FeedPost } from "@/lib/social";
import { cn } from "@/lib/utils";

const authRoute = getRouteApi("/_authenticated");

export function timeAgo(iso: string) {
  return `${formatDistanceToNowStrict(new Date(iso))} ago`;
}

export function PostCard({ post, onDeleted }: { post: FeedPost; onDeleted?: () => void }) {
  const { userId: me } = authRoute.useRouteContext();
  const like = useSocialMutation((liked: boolean) => setLike(me, post.id, liked));
  const remove = useSocialMutation(() => deletePost(post.id), onDeleted);

  return (
    <article className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <Link to="/u/$username" params={{ username: post.author.username }} tabIndex={-1}>
          <UserAvatar name={post.author.display_name} />
        </Link>
        <div className="min-w-0">
          <Link
            to="/u/$username"
            params={{ username: post.author.username }}
            className="block truncate font-semibold hover:underline"
          >
            {post.author.display_name}
          </Link>
          <p className="truncate text-sm text-muted-foreground">
            @{post.author.username} · {timeAgo(post.created_at)}
          </p>
        </div>
        {post.author.id === me && (
          <button
            type="button"
            aria-label="Delete post"
            disabled={remove.isPending}
            onClick={() => {
              if (window.confirm("Delete this post? This can't be undone.")) remove.mutate(undefined);
            }}
            className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive disabled:opacity-50"
          >
            <Trash2 className="size-4" />
          </button>
        )}
      </div>

      <p className="mt-3 text-[15px] leading-relaxed break-words whitespace-pre-wrap">
        {post.content}
      </p>

      <div className="mt-3 flex items-center gap-1 text-sm text-muted-foreground">
        <button
          type="button"
          aria-pressed={post.likedByMe}
          aria-label={post.likedByMe ? "Unlike" : "Like"}
          disabled={like.isPending}
          onClick={() => like.mutate(!post.likedByMe)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors hover:bg-secondary",
            post.likedByMe && "font-semibold text-like",
          )}
        >
          <Heart className={cn("size-4", post.likedByMe && "fill-current")} />
          <span data-testid="like-count">{post.likeCount}</span>
        </button>
        <Link
          to="/post/$postId"
          params={{ postId: post.id }}
          aria-label={`${post.commentCount} comments`}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors hover:bg-secondary"
        >
          <MessageCircle className="size-4" />
          <span>{post.commentCount}</span>
        </Link>
      </div>
    </article>
  );
}
