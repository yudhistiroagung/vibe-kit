import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/api-client';
import { statsQueryKeys } from './queryKeys';

export function useGetAdminStats() {
  return useQuery({
    queryKey: statsQueryKeys.all,
    queryFn: async () => {
      const res = await apiClient.api.admin.stats.$get();
      if (!res.ok) {
        throw new Error('Failed to load stats');
      }
      return res.json();
    },
  });
}
