import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { LoginInput } from '@vibe-kit/shared';
import { adminAuthClient } from '../../lib/auth-client';
import { authQueryKeys } from './queryKeys';

export function useEmailSignIn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: LoginInput) => {
      const { data, error } = await adminAuthClient.signIn.email({
        email: input.email,
        password: input.password,
      });
      if (error) {
        throw new Error(error.message ?? 'Invalid admin credentials.');
      }
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authQueryKeys.session });
    },
  });
}
