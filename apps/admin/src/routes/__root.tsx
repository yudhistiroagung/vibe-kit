import type { QueryClient } from '@tanstack/react-query';
import { Link, Outlet, createRootRouteWithContext, useNavigate } from '@tanstack/react-router';
import { Badge, Button } from '@vibe-kit/ui-kit';
import { LogOut, ShieldCheck } from 'lucide-react';
import { adminAuthClient } from '../lib/auth-client';

export interface RouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: AdminRootLayout,
});

function AdminRootLayout() {
  const navigate = useNavigate();
  const { data: session } = adminAuthClient.useSession();

  async function handleSignOut() {
    await adminAuthClient.signOut();
    await navigate({ to: '/login' });
  }

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <ShieldCheck className="size-4" />
              <span>vibe-kit</span>
            </Link>
            <Badge variant="secondary">Admin</Badge>
          </div>
          {session ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground hidden sm:inline">
                {session.user.email}
              </span>
              <Button variant="outline" size="sm" onClick={handleSignOut}>
                <LogOut className="size-3.5" />
                Sign out
              </Button>
            </div>
          ) : null}
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
