export const usersQueryKeys = {
  all: ['admin', 'users'] as const,
  list: (params: { page: number; limit: number }) => [...usersQueryKeys.all, params] as const,
};
