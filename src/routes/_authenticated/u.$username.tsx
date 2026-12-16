import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";

import { UserAvatar } from "@/components/brand";
import { FollowButton } from "@/components/follow-button";
import { PostCard } from "@/components/post-card";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/head";
import { profilePageQuery } from "@/lib/social";

export const Route = createFileRoute("/_authenticated/u/$username")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(profilePageQuery(context.userId, params.username)),
  head: ({ params }) => pageHead(`@${params.username}`, `@${params.username} on BuzzConnect.`),
  component: ProfilePage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <span className="text-sm text-muted-foreground">
      <strong className="font-display text-base text-foreground">{value}</strong> {label}
    </span>
  );
}

function ProfilePage() {
  const { userId } = Route.useRouteContext();
  const { username } = Route.useParams();
  const { data } = useSuspenseQuery(profilePageQuery(userId, username));
  const { profile, posts } = data;
  const isMe = profile.id === userId;

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border bg-card p-5 sm:p-6">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
          <UserAvatar name={profile.display_name} className="size-16 text-xl" />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-extrabold">{profile.display_name}</h1>
            <p className="truncate text-muted-foreground">@{profile.username}</p>
          </div>
          <div className="col-span-2 sm:col-span-1">
            {isMe ? (
              <Button asChild size="sm" variant="outline" className="rounded-full px-4">
                <Link to="/settings">Edit profile</Link>
              </Button>
            ) : (
              <FollowButton
                userId={profile.id}
                name={profile.display_name}
                following={data.followedByMe}
              />
            )}
          </div>
        </div>
        {profile.bio && <p className="mt-4 break-words whitespace-pre-wrap">{profile.bio}</p>}
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
          <Stat value={posts.length} label={posts.length === 1 ? "post" : "posts"} />
          <Stat value={data.followers} label={data.followers === 1 ? "follower" : "followers"} />
          <Stat value={data.following} label="following" />
          <span className="text-sm text-muted-foreground">
            Joined {format(new Date(profile.created_at), "MMMM yyyy")}
          </span>
        </div>
      </section>

      {posts.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
          {isMe ? "You haven't posted yet." : `${profile.display_name} hasn't posted yet.`}
        </p>
      ) : (
        posts.map((post) => <PostCard key={post.id} post={post} />)
      )}
    </div>
  );
}
