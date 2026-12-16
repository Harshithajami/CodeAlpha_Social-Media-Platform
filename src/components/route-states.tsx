import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="rounded-2xl border bg-card p-8 text-center">
      <h2 className="text-xl font-bold">This didn't load</h2>
      <p className="mt-2 text-sm text-muted-foreground">Check your connection and try again.</p>
      <Button
        className="mt-4"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="rounded-2xl border bg-card p-8 text-center">
      <h2 className="text-xl font-bold">Nothing here</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        This may have been deleted, or the link is wrong.
      </p>
      <Button asChild className="mt-4">
        <Link to="/feed">Back to the feed</Link>
      </Button>
    </div>
  );
}
