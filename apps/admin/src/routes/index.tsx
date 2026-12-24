import { useQuery } from '@tanstack/react-query';
import { createFileRoute, redirect } from '@tanstack/react-router';
import {
  Alert,
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@vibe-kit/ui-kit';
import { apiClient } from '../lib/api-client';
import { adminAuthClient } from '../lib/auth-client';

export const Route = createFileRoute('/')({
  beforeLoad: async () => {
    const { data } = await adminAuthClient.getSession();
    if (!data?.session) {
      throw redirect({ to: '/login' });
    }
  },
  component: AdminDashboardPage,
});

function statusBadgeVariant(status: string) {
  if (status === 'success') return 'success';
  if (status === 'failed') return 'destructive';
  return 'warning';
}

function AdminDashboardPage() {
  const statsQuery = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: async () => {
      const res = await apiClient.api.admin.stats.$get();
      if (!res.ok) throw new Error('Failed to load stats');
      return res.json();
    },
  });

  const usersQuery = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: async () => {
      const res = await apiClient.api.admin.users.$get({ query: { page: '1', limit: '20' } });
      if (!res.ok) throw new Error('Failed to load users');
      return res.json();
    },
  });

  const cronRunsQuery = useQuery({
    queryKey: ['admin', 'cron-runs'],
    queryFn: async () => {
      const res = await apiClient.api.admin['cron-runs'].$get({
        query: { page: '1', limit: '20' },
      });
      if (!res.ok) throw new Error('Failed to load cron runs');
      return res.json();
    },
  });

  const hasError = statsQuery.isError || usersQuery.isError || cronRunsQuery.isError;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
        <p className="text-sm text-muted-foreground">
          Isolated admin console backed by dedicated admin auth tables and session cookies.
        </p>
      </div>

      {hasError ? (
        <Alert variant="destructive">
          One or more admin endpoints failed to load. Confirm your admin session is active.
        </Alert>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Web users</CardDescription>
            <CardTitle className="text-3xl">{statsQuery.data?.totalWebUsers ?? '—'}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Notes created</CardDescription>
            <CardTitle className="text-3xl">{statsQuery.data?.totalNotes ?? '—'}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Latest cron status</CardDescription>
            <CardTitle className="text-xl flex items-center gap-2">
              {statsQuery.data?.latestCronRun ? (
                <>
                  <Badge variant={statusBadgeVariant(statsQuery.data.latestCronRun.status)}>
                    {statsQuery.data.latestCronRun.status}
                  </Badge>
                  <span className="text-sm font-normal text-muted-foreground">
                    {statsQuery.data.latestCronRun.jobName}
                  </span>
                </>
              ) : (
                <span className="text-sm font-normal text-muted-foreground">No runs yet</span>
              )}
            </CardTitle>
          </CardHeader>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Registered web users</CardTitle>
          <CardDescription>
            Sanitized user records from the isolated web authentication pool.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usersQuery.data?.items.length ? (
                usersQuery.data.items.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Badge variant={user.emailVerified ? 'success' : 'outline'}>
                        {user.emailVerified ? 'Yes' : 'No'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(user.createdAt).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    {usersQuery.isLoading ? 'Loading users...' : 'No web users registered yet.'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cron execution history</CardTitle>
          <CardDescription>Audit log recorded by apps/cron in cron_runs.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Job</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Started</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cronRunsQuery.data?.items.length ? (
                cronRunsQuery.data.items.map((run) => (
                  <TableRow key={run.id}>
                    <TableCell className="font-medium">{run.jobName}</TableCell>
                    <TableCell>
                      <Badge variant={statusBadgeVariant(run.status)}>{run.status}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(run.startedAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-muted-foreground font-mono text-xs">
                      {run.errorMessage ?? (run.details ? JSON.stringify(run.details) : '—')}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    {cronRunsQuery.isLoading
                      ? 'Loading cron runs...'
                      : 'No cron runs recorded yet.'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
