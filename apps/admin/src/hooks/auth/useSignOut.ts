import { useMutation, useQueryClient } from '@tanstack/react-query';
import { adminAuthClient } from '../../lib/auth-client';
import { authQueryKeys } from './queryKeys';

export function useSignOut() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data, error } = await adminAuthClient.signOut();
      if (error) {
        throw new Error(error.message ?? 'Unable to sign out.');
      }
      return data;
    },
    onSuccess: () => {
      queryClient.setQueryData(authQueryKeys.session, null);
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== authQueryKeys.all[0],
      });
    },
  });
}
