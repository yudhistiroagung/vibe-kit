import { createFileRoute, redirect } from '@tanstack/react-router';
import { adminAuthClient } from '../lib/auth-client';
import { Dashboard } from '../pages/dashboard';

export const Route = createFileRoute('/')({
  beforeLoad: async () => {
    const { data } = await adminAuthClient.getSession();
    if (!data?.session) {
      throw redirect({ to: '/login' });
    }
  },
  component: Dashboard,
});
