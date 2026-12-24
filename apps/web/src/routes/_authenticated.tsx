import { Outlet, createFileRoute, redirect } from '@tanstack/react-router';
import { sessionQueryOptions } from '../hooks/auth';

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context }) => {
    const data = await context.queryClient.query(sessionQueryOptions);
    if (!data?.session) {
      throw redirect({ to: '/login' });
    }
    return {
      session: data.session,
      user: data.user,
    };
  },
  component: Outlet,
});
