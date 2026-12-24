import { useMutation } from '@tanstack/react-query';
import type { LoginInput } from '@vibe-kit/shared';
import { adminAuthClient } from '../../lib/auth-client';

export function useEmailSignIn() {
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
  });
}
