import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { RegisterInput } from '@vibe-kit/shared';
import { webAuthClient } from '../../lib/auth-client';
import { authQueryKeys } from './queryKeys';

export function useEmailSignUp() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: RegisterInput) => {
      const { data, error } = await webAuthClient.signUp.email({
        name: input.name,
        email: input.email,
        password: input.password,
      });
      if (error) {
        throw new Error(error.message ?? 'Unable to create account.');
      }
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authQueryKeys.session });
    },
  });
}
