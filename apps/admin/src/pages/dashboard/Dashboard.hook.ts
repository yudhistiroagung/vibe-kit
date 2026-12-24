import { useGetCronRuns } from '../../hooks/cron-runs';
import { useGetAdminStats } from '../../hooks/stats';
import { useGetAdminUsers } from '../../hooks/users';

export function useDashboard() {
  const statsQuery = useGetAdminStats();
  const usersQuery = useGetAdminUsers();
  const cronRunsQuery = useGetCronRuns();

  return {
    stats: statsQuery.data ?? null,
    users: usersQuery.data?.items ?? [],
    isLoadingUsers: usersQuery.isLoading,
    cronRuns: cronRunsQuery.data?.items ?? [],
    isLoadingCronRuns: cronRunsQuery.isLoading,
    hasError: statsQuery.isError || usersQuery.isError || cronRunsQuery.isError,
  };
}
