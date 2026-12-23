import { useMutation } from "@tanstack/react-query";
import type { LoginInput } from "@vibe-kit/shared";
import { webAuthClient } from "../../lib/auth-client";

export function useEmailSignIn() {
  return useMutation({
    mutationFn: async (input: LoginInput) => {
      const { data, error } = await webAuthClient.signIn.email({
        email: input.email,
        password: input.password,
      });
      if (error) {
        throw new Error(error.message ?? "Unable to sign in. Check your credentials.");
      }
      return data;
    },
  });
}
