import { useMutation } from '@tanstack/react-query';
import { webAuthClient } from '../../lib/auth-client';

export function useSignOut() {
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await webAuthClient.signOut();
      if (error) {
        throw new Error(error.message ?? 'Unable to sign out.');
      }
      return data;
    },
  });
}
