import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import { type LoginInput, loginSchema } from "@vibe-kit/shared";
import { useForm } from "react-hook-form";
import { useEmailSignIn } from "../../hooks/auth";

export function useLogin() {
  const navigate = useNavigate();
  const signInMutation = useEmailSignIn();

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  function onSubmit(values: LoginInput) {
    signInMutation.mutate(values, {
      onSuccess: () => {
        void navigate({ to: "/notes" });
      },
    });
  }

  return {
    control: form.control,
    isSubmitting: signInMutation.isPending,
    serverError: signInMutation.error?.message ?? null,
    handleSubmit: form.handleSubmit(onSubmit),
  };
}
