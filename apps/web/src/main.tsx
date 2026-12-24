import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { authQueryKeys } from './hooks/auth';
import './index.css';
import { setUnauthorizedHandler } from './lib/api-client';
import { routeTree } from './routeTree.gen';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 15,
      retry: 1,
    },
  },
});

const router = createRouter({
  routeTree,
  context: { queryClient },
});

setUnauthorizedHandler(() => {
  queryClient.setQueryData(authQueryKeys.session, null);
  queryClient.removeQueries({
    predicate: (query) => query.queryKey[0] !== authQueryKeys.all[0],
  });
  const pathname = router.state.location.pathname;
  if (pathname !== '/login' && pathname !== '/register') {
    void router.navigate({ to: '/login' });
  }
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
