import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";

import { UserAvatar } from "@/components/brand";
import { FollowButton } from "@/components/follow-button";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/head";
import { peopleQuery } from "@/lib/social";

export const Route = createFileRoute("/_authenticated/people")({
  validateSearch: (s: Record<string, unknown>): { q?: string } => {
    const q = s["q"];
    return typeof q === "string" && q.trim() ? { q: q.trim().slice(0, 40) } : {};
  },
  loaderDeps: ({ search }) => ({ q: search.q ?? "" }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(peopleQuery(context.userId, deps.q)),
  head: () => pageHead("People", "Find people to follow on BuzzConnect."),
  component: PeoplePage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function PeoplePage() {
  const { userId } = Route.useRouteContext();
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [text, setText] = useState(q);
  const { data: people } = useSuspenseQuery(peopleQuery(userId, q));

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold">People</h1>
      <form
        role="search"
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const next = text.trim();
          void navigate({ to: ".", search: next ? { q: next } : {} });
        }}
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search people"
            placeholder="Search by name or username"
            maxLength={40}
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="h-10 rounded-full bg-card pl-9"
          />
        </div>
        <Button type="submit" className="h-10 rounded-full px-5">
          Search
        </Button>
      </form>

      {people.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
          {q ? `Nobody matches “${q}”.` : "Nobody else has joined yet. Invite a friend!"}
        </p>
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {people.map((person) => (
            <li
              key={person.id}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4"
            >
              <UserAvatar name={person.display_name} />
              <div className="min-w-0">
                <Link
                  to="/u/$username"
                  params={{ username: person.username }}
                  className="block truncate font-semibold hover:underline"
                >
                  {person.display_name}
                </Link>
                <p className="truncate text-sm text-muted-foreground">
                  @{person.username}
                  {person.bio ? ` · ${person.bio}` : ""}
                </p>
              </div>
              <FollowButton
                userId={person.id}
                name={person.display_name}
                following={person.followedByMe}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
