import { createFileRoute, redirect } from '@tanstack/react-router';
import { sessionQueryOptions } from '../hooks/auth';

export const Route = createFileRoute('/')({
  beforeLoad: async ({ context }) => {
    const data = await context.queryClient.query(sessionQueryOptions);
    throw redirect({ to: data?.session ? '/notes' : '/login' });
  },
});
