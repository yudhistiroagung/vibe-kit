import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/api-client';
import { usersQueryKeys } from './queryKeys';
import type { AdminUsersQueryParams } from './users.types';

export function useGetAdminUsers(params: AdminUsersQueryParams = {}) {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;

  return useQuery({
    queryKey: usersQueryKeys.list({ page, limit }),
    queryFn: async () => {
      const res = await apiClient.api.admin.users.$get({
        query: { page: String(page), limit: String(limit) },
      });
      if (!res.ok) {
        throw new Error('Failed to load users');
      }
      return res.json();
    },
  });
}
