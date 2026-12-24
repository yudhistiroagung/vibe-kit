import { useNavigate } from '@tanstack/react-router';
import { useSession, useSignOut } from '../../hooks/auth';

export function useRootLayout() {
  const navigate = useNavigate();
  const { data: session } = useSession();
  const signOutMutation = useSignOut();

  function handleSignOut() {
    signOutMutation.mutate(undefined, {
      onSuccess: () => {
        void navigate({ to: '/login' });
      },
    });
  }

  return {
    session,
    isSigningOut: signOutMutation.isPending,
    handleSignOut,
  };
}
