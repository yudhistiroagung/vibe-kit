import { Badge, Card, CardDescription, CardHeader, CardTitle } from '@vibe-kit/ui-kit';
import type { AdminStatsResponse } from '../../hooks/stats';
import { statusBadgeVariant } from './statusBadgeVariant';

export interface StatsOverviewProps {
  stats: AdminStatsResponse | null;
}

export function StatsOverview({ stats }: StatsOverviewProps) {
  return (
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
  );
}
