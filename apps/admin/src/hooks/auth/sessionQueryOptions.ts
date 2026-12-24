import { queryOptions } from '@tanstack/react-query';
import { adminAuthClient } from '../../lib/auth-client';
import { authQueryKeys } from './queryKeys';

export const SESSION_STALE_TIME_MS = 1000 * 60 * 5;

export const sessionQueryOptions = queryOptions({
  queryKey: authQueryKeys.session,
  queryFn: async () => {
    const { data, error } = await adminAuthClient.getSession();
    if (error) {
      throw new Error(error.message ?? 'Unable to load session.');
    }
    return data ?? null;
  },
  staleTime: SESSION_STALE_TIME_MS,
  retry: false,
});
