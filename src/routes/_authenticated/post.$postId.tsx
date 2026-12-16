import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Trash2 } from "lucide-react";

import { UserAvatar } from "@/components/brand";
import { Composer } from "@/components/composer";
import { PostCard, timeAgo } from "@/components/post-card";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { useSocialMutation } from "@/hooks/use-social-mutation";
import { pageHead } from "@/lib/head";
import { COMMENT_MAX, createComment, deleteComment, postPageQuery } from "@/lib/social";

export const Route = createFileRoute("/_authenticated/post/$postId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(postPageQuery(context.userId, params.postId)),
  head: () => pageHead("Post", "A post and its comments on BuzzConnect."),
  component: PostPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function PostPage() {
  const { userId } = Route.useRouteContext();
  const { postId } = Route.useParams();
  const navigate = useNavigate();
  const { data } = useSuspenseQuery(postPageQuery(userId, postId));
  const removeComment = useSocialMutation(deleteComment);

  return (
    <div className="space-y-4">
      <Link
        to="/feed"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to feed
      </Link>

      <PostCard post={data.post} onDeleted={() => void navigate({ to: "/feed" })} />

      <h2 className="pt-2 text-xl font-bold">
        {data.comments.length === 1 ? "1 comment" : `${data.comments.length} comments`}
      </h2>

      <Composer
        label="New comment"
        placeholder="Write a comment…"
        submitLabel="Comment"
        max={COMMENT_MAX}
        rows={2}
        onSubmit={(text) => createComment(postId, text)}
      />

      {data.comments.length > 0 && (
        <ul className="divide-y rounded-2xl border bg-card">
          {data.comments.map((comment) => (
            <li key={comment.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3 p-4">
              <UserAvatar name={comment.author.display_name} className="size-8 text-xs" />
              <div className="min-w-0">
                <p className="truncate text-sm">
                  <Link
                    to="/u/$username"
                    params={{ username: comment.author.username }}
                    className="font-semibold hover:underline"
                  >
                    {comment.author.display_name}
                  </Link>{" "}
                  <span className="text-muted-foreground">· {timeAgo(comment.created_at)}</span>
                </p>
                <p className="mt-0.5 text-[15px] break-words whitespace-pre-wrap">
                  {comment.content}
                </p>
              </div>
              {comment.author.id === userId && (
                <button
                  type="button"
                  aria-label="Delete comment"
                  disabled={removeComment.isPending}
                  onClick={() => removeComment.mutate(comment.id)}
                  className="self-start rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive disabled:opacity-50"
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
