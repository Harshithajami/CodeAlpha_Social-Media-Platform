import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

// Every write can change counts shown on several pages, so refresh them all.
export function useSocialMutation<TInput>(
  mutationFn: (input: TInput) => Promise<void>,
  onDone?: () => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      onDone?.();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Something went wrong. Try again.");
    },
  });
}
