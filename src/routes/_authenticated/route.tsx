import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Outlet, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { Home, LogOut, Settings, UserRound, Users } from "lucide-react";

import { Brand, BrandMark } from "@/components/brand";
import { supabase } from "@/integrations/supabase/client";
import { myProfileQuery } from "@/lib/social";

// Everything under this folder needs a signed-in user. The session lives in the browser,
// so this layout never renders on the server.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { userId: data.user.id };
  },
  component: AppShell,
});

const navLink =
  "inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground";
const activeProps = { className: "bg-accent text-foreground" };

function AppShell() {
  const { userId } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: me } = useQuery(myProfileQuery(userId));

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur-md">
        <div className="mx-auto grid max-w-2xl grid-cols-[auto_minmax(0,1fr)] items-center gap-2 px-4 py-2.5">
          <Link to="/feed" aria-label="BuzzConnect home">
            <Brand className="hidden sm:inline-flex" />
            <BrandMark className="sm:hidden" />
          </Link>
          <nav aria-label="Main" className="flex items-center justify-end gap-0.5">
            <Link to="/feed" className={navLink} activeProps={activeProps}>
              <Home className="size-4" />
              <span className="hidden sm:inline">Feed</span>
              <span className="sr-only sm:hidden">Feed</span>
            </Link>
            <Link to="/people" className={navLink} activeProps={activeProps}>
              <Users className="size-4" />
              <span className="hidden sm:inline">People</span>
              <span className="sr-only sm:hidden">People</span>
            </Link>
            {me && (
              <Link
                to="/u/$username"
                params={{ username: me.username }}
                className={navLink}
                activeProps={activeProps}
              >
                <UserRound className="size-4" />
                <span className="hidden sm:inline">Profile</span>
                <span className="sr-only sm:hidden">Profile</span>
              </Link>
            )}
            <Link to="/settings" className={navLink} activeProps={activeProps} aria-label="Settings">
              <Settings className="size-4" />
            </Link>
            <button type="button" className={navLink} onClick={handleSignOut} aria-label="Sign out">
              <LogOut className="size-4" />
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
