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
import { useDashboard } from './Dashboard.hook';

function statusBadgeVariant(status: string) {
  if (status === 'success') return 'success';
  if (status === 'failed') return 'destructive';
  return 'warning';
}

export function Dashboard() {
  const { stats, users, isLoadingUsers, cronRuns, isLoadingCronRuns, hasError } = useDashboard();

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
            <CardTitle className="text-3xl">{stats?.totalWebUsers ?? '—'}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Notes created</CardDescription>
            <CardTitle className="text-3xl">{stats?.totalNotes ?? '—'}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Latest cron status</CardDescription>
            <CardTitle className="text-xl flex items-center gap-2">
              {stats?.latestCronRun ? (
                <>
                  <Badge variant={statusBadgeVariant(stats.latestCronRun.status)}>
                    {stats.latestCronRun.status}
                  </Badge>
                  <span className="text-sm font-normal text-muted-foreground">
                    {stats.latestCronRun.jobName}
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
              {users.length ? (
                users.map((user) => (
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
                    {isLoadingUsers ? 'Loading users...' : 'No web users registered yet.'}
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
              {cronRuns.length ? (
                cronRuns.map((run) => (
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
                    {isLoadingCronRuns ? 'Loading cron runs...' : 'No cron runs recorded yet.'}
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
