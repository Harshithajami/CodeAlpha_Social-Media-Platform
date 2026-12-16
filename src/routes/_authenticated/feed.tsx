import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";

import { Composer } from "@/components/composer";
import { PostCard } from "@/components/post-card";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { pageHead } from "@/lib/head";
import { POST_MAX, createPost, feedQuery, type FeedTab } from "@/lib/social";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/feed")({
  validateSearch: (s: Record<string, unknown>): { tab?: "following" } =>
    s["tab"] === "following" ? { tab: "following" } : {},
  loaderDeps: ({ search }): { tab: FeedTab } => ({ tab: search.tab ?? "all" }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(feedQuery(context.userId, deps.tab)),
  head: () => pageHead("Feed", "The latest posts on BuzzConnect."),
  component: FeedPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const tabClass = "rounded-full px-4 py-1.5 text-sm font-medium transition-colors";

function FeedPage() {
  const { userId } = Route.useRouteContext();
  const search = Route.useSearch();
  const tab: FeedTab = search.tab ?? "all";
  const { data: posts } = useSuspenseQuery(feedQuery(userId, tab));

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Feed</h1>
      <Composer
        label="New post"
        placeholder="What's buzzing?"
        submitLabel="Post"
        max={POST_MAX}
        onSubmit={createPost}
      />

      <div className="inline-flex rounded-full border bg-card p-1">
        <Link
          to="/feed"
          search={{}}
          className={cn(tabClass, tab === "all" ? "bg-ink text-ink-foreground" : "text-muted-foreground")}
        >
          Everyone
        </Link>
        <Link
          to="/feed"
          search={{ tab: "following" }}
          className={cn(
            tabClass,
            tab === "following" ? "bg-ink text-ink-foreground" : "text-muted-foreground",
          )}
        >
          Following
        </Link>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-8 text-center">
          <h2 className="text-xl font-bold">
            {tab === "following" ? "Your following feed is quiet" : "No posts yet"}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {tab === "following" ? (
              <>
                Follow a few people to see their posts here.{" "}
                <Link to="/people" className="font-semibold text-foreground underline underline-offset-4">
                  Find people
                </Link>
              </>
            ) : (
              "Be the first to post something."
            )}
          </p>
        </div>
      ) : (
        posts.map((post) => <PostCard key={post.id} post={post} />)
      )}
    </div>
  );
}
