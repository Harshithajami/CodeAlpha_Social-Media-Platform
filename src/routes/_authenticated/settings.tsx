import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSocialMutation } from "@/hooks/use-social-mutation";
import { pageHead } from "@/lib/head";
import { myProfileQuery, profileSchema, updateProfile, type ProfileInput } from "@/lib/social";

export const Route = createFileRoute("/_authenticated/settings")({
  loader: ({ context }) => context.queryClient.ensureQueryData(myProfileQuery(context.userId)),
  head: () => pageHead("Edit profile", "Change your BuzzConnect name, username and bio."),
  component: SettingsPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function SettingsPage() {
  const { userId } = Route.useRouteContext();
  const { data: profile } = useSuspenseQuery(myProfileQuery(userId));
  const [form, setForm] = useState<ProfileInput>({
    username: profile.username,
    display_name: profile.display_name,
    bio: profile.bio,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileInput, string>>>({});
  const save = useSocialMutation(
    (input: ProfileInput) => updateProfile(userId, input),
    () => toast.success("Profile saved"),
  );

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = profileSchema.safeParse(form);
    if (!parsed.success) {
      const next: Partial<Record<keyof ProfileInput, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "username" || key === "display_name" || key === "bio") next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    save.mutate(parsed.data);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold">Edit profile</h1>
      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border bg-card p-5 sm:p-6">
        <div className="space-y-1.5">
          <Label htmlFor="display_name">Name</Label>
          <Input
            id="display_name"
            maxLength={50}
            value={form.display_name}
            onChange={(e) => setForm({ ...form, display_name: e.target.value })}
          />
          {errors.display_name && <p className="text-sm text-destructive">{errors.display_name}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            maxLength={20}
            autoCapitalize="none"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
          />
          {errors.username ? (
            <p className="text-sm text-destructive">{errors.username}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              3–20 characters: letters, numbers or underscores.
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bio">Bio</Label>
          <Textarea
            id="bio"
            rows={3}
            maxLength={160}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
          {errors.bio ? (
            <p className="text-sm text-destructive">{errors.bio}</p>
          ) : (
            <p className="text-xs text-muted-foreground">{form.bio.length}/160</p>
          )}
        </div>
        <Button type="submit" className="rounded-full px-6" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save changes"}
        </Button>
      </form>
    </div>
  );
}
