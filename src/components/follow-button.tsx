import { getRouteApi } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { useSocialMutation } from "@/hooks/use-social-mutation";
import { setFollow } from "@/lib/social";

const authRoute = getRouteApi("/_authenticated");

export function FollowButton({
  userId,
  name,
  following,
}: {
  userId: string;
  name: string;
  following: boolean;
}) {
  const { userId: me } = authRoute.useRouteContext();
  const mutation = useSocialMutation((follow: boolean) => setFollow(me, userId, follow));
  if (userId === me) return null;
  return (
    <Button
      size="sm"
      variant={following ? "outline" : "default"}
      className="rounded-full px-4"
      disabled={mutation.isPending}
      aria-label={following ? `Unfollow ${name}` : `Follow ${name}`}
      onClick={() => mutation.mutate(!following)}
    >
      {following ? "Following" : "Follow"}
    </Button>
  );
}
