import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSocialMutation } from "@/hooks/use-social-mutation";
import { cn } from "@/lib/utils";

// Shared by new posts and new comments.
export function Composer({
  label,
  placeholder,
  submitLabel,
  max,
  rows = 3,
  onSubmit,
}: {
  label: string;
  placeholder: string;
  submitLabel: string;
  max: number;
  rows?: number;
  onSubmit: (text: string) => Promise<void>;
}) {
  const [text, setText] = useState("");
  const mutation = useSocialMutation(onSubmit, () => setText(""));
  const length = text.trim().length;
  const invalid = length === 0 || length > max;

  return (
    <form
      className="rounded-2xl border bg-card p-4 shadow-xs focus-within:ring-2 focus-within:ring-ring"
      onSubmit={(event) => {
        event.preventDefault();
        if (!invalid) mutation.mutate(text);
      }}
    >
      <Textarea
        aria-label={label}
        placeholder={placeholder}
        rows={rows}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="resize-none border-0 bg-transparent p-0 text-[15px] shadow-none focus-visible:ring-0"
      />
      <div className="mt-3 flex items-center justify-between gap-3">
        <span
          className={cn("text-xs text-muted-foreground", length > max && "font-semibold text-destructive")}
        >
          {length}/{max}
        </span>
        <Button type="submit" className="rounded-full px-5" disabled={invalid || mutation.isPending}>
          {mutation.isPending ? "Sending…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
