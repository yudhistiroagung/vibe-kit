import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../lib/api-client';
import type { UpdateNoteVariables } from './notes.types';
import { notesQueryKeys } from './queryKeys';

export function useUpdateNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, values }: UpdateNoteVariables) => {
      const res = await apiClient.api.v1.notes[':id'].$patch({
        param: { id },
        json: values,
      });
      if (!res.ok) {
        throw new Error('Failed to update note');
      }
      return res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: notesQueryKeys.all });
    },
  });
}
