import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import { type RegisterInput, registerSchema } from "@vibe-kit/shared";
import { useForm } from "react-hook-form";
import { useEmailSignUp } from "../../hooks/auth";

export function useRegister() {
  const navigate = useNavigate();
  const signUpMutation = useEmailSignUp();

  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  function onSubmit(values: RegisterInput) {
    signUpMutation.mutate(values, {
      onSuccess: () => {
        void navigate({ to: "/notes" });
      },
    });
  }

  return {
    control: form.control,
    isSubmitting: signUpMutation.isPending,
    serverError: signUpMutation.error?.message ?? null,
    handleSubmit: form.handleSubmit(onSubmit),
  };
}
