import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/api-client';
import type { CronRunsQueryParams } from './cron-runs.types';
import { cronRunsQueryKeys } from './queryKeys';

export function useGetCronRuns(params: CronRunsQueryParams = {}) {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;

  return useQuery({
    queryKey: cronRunsQueryKeys.list({ page, limit }),
    queryFn: async () => {
      const res = await apiClient.api.admin['cron-runs'].$get({
        query: { page: String(page), limit: String(limit) },
      });
      if (!res.ok) {
        throw new Error('Failed to load cron runs');
      }
      return res.json();
    },
  });
}
