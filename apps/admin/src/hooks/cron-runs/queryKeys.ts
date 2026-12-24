export const cronRunsQueryKeys = {
  all: ['admin', 'cron-runs'] as const,
  list: (params: { page: number; limit: number }) => [...cronRunsQueryKeys.all, params] as const,
};
