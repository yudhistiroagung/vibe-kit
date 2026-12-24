import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/api-client';
import type { NoteItem } from './notes.types';
import { notesQueryKeys } from './queryKeys';

export function useGetNotes() {
  return useQuery({
    queryKey: notesQueryKeys.all,
    queryFn: async () => {
      const res = await apiClient.api.v1.notes.$get();
      if (!res.ok) {
        throw new Error('Failed to load notes');
      }
      const data = await res.json();
      return data.items as NoteItem[];
    },
  });
}
