import { Link, createFileRoute } from "@tanstack/react-router";
import { Heart, MessageCircle, UserPlus } from "lucide-react";

import { Brand, UserAvatar } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-auth";

const DESCRIPTION =
  "BuzzConnect is a mini social network. Make a profile, share posts, comment, like and follow the people you care about.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BuzzConnect — share what's buzzing" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "BuzzConnect — share what's buzzing" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  {
    icon: UserPlus,
    title: "Profiles & follows",
    text: "Pick a username, write a short bio and follow people to fill your feed.",
  },
  {
    icon: MessageCircle,
    title: "Posts & comments",
    text: "Share a thought in a few lines and talk it over in the comments.",
  },
  {
    icon: Heart,
    title: "Likes",
    text: "One tap to show a post some love. Tap again to take it back.",
  },
];

function Index() {
  const session = useSession();
  const signedIn = Boolean(session);

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5">
        <Brand />
        {signedIn ? (
          <Button asChild className="rounded-full px-5">
            <Link to="/feed">Open your feed</Link>
          </Button>
        ) : (
          <Button asChild variant="outline" className="rounded-full px-5">
            <Link to="/auth">Sign in</Link>
          </Button>
        )}
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-20">
        <section className="grid items-center gap-10 py-10 md:grid-cols-[1.1fr_0.9fr] md:py-16">
          <div>
            <p className="inline-block rounded-full bg-accent px-3 py-1 text-sm font-medium">
              A small, friendly social network
            </p>
            <h1 className="mt-5 text-5xl leading-[1.02] font-extrabold sm:text-6xl">
              Share what's <span className="bg-primary px-2">buzzing</span> with your people.
            </h1>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">
              Post a thought, follow friends, and keep the conversation going in the comments.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full">
                <Link to={signedIn ? "/feed" : "/auth"}>
                  {signedIn ? "Open your feed" : "Join BuzzConnect"}
                </Link>
              </Button>
            </div>
          </div>

          <div aria-hidden="true" className="relative mx-auto w-full max-w-sm">
            <div className="absolute -inset-3 -rotate-3 rounded-3xl bg-primary" />
            <div className="relative rounded-2xl border bg-card p-5 shadow-lg">
              <div className="flex items-center gap-3">
                <UserAvatar name="Asha Rao" />
                <div>
                  <p className="font-semibold">Asha Rao</p>
                  <p className="text-sm text-muted-foreground">@asha · 2 minutes ago</p>
                </div>
              </div>
              <p className="mt-3 text-[15px] leading-relaxed">
                Finally shipped my first full-stack project. Coffee tastes better today ☕
              </p>
              <div className="mt-4 flex gap-5 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-semibold text-like">
                  <Heart className="size-4 fill-current" /> 24
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MessageCircle className="size-4" /> 6
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border bg-card p-6">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-accent">
                <Icon className="size-5" />
              </span>
              <h2 className="mt-4 text-xl font-bold">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
