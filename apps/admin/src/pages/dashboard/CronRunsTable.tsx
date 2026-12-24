import {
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
import type { CronRunItem } from '../../hooks/cron-runs';
import { statusBadgeVariant } from './statusBadgeVariant';

export interface CronRunsTableProps {
  cronRuns: CronRunItem[];
  isLoading: boolean;
}

export function CronRunsTable({ cronRuns, isLoading }: CronRunsTableProps) {
  return (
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
                  {isLoading ? 'Loading cron runs...' : 'No cron runs recorded yet.'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
