import { Alert } from '@vibe-kit/ui-kit';
import { CronRunsTable } from './CronRunsTable';
import { useDashboard } from './Dashboard.hook';
import { RegisteredUsersTable } from './RegisteredUsersTable';
import { StatsOverview } from './StatsOverview';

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

      <StatsOverview stats={stats} />
      <RegisteredUsersTable users={users} isLoading={isLoadingUsers} />
      <CronRunsTable cronRuns={cronRuns} isLoading={isLoadingCronRuns} />
    </div>
  );
}
