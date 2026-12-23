import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateNoteInput } from "@vibe-kit/shared";
import { apiClient } from "../../lib/api-client";
import { notesQueryKeys } from "./queryKeys";

export function useCreateNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: CreateNoteInput) => {
      const res = await apiClient.api.v1.notes.$post({ json: values });
      if (!res.ok) {
        throw new Error("Failed to create note");
      }
      return res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notesQueryKeys.all });
    },
  });
}
