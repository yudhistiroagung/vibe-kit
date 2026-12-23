import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../../lib/api-client";
import { notesQueryKeys } from "./queryKeys";

export function useDeleteNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiClient.api.v1.notes[":id"].$delete({ param: { id } });
      if (!res.ok) {
        throw new Error("Failed to delete note");
      }
      return res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notesQueryKeys.all });
    },
  });
}
