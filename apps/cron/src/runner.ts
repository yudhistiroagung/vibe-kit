import { cronRuns, getDb } from '@vibe-kit/db';
import { eq } from 'drizzle-orm';

export interface CronJob {
  name: string;
  schedule: string;
  description: string;
  run: () => Promise<Record<string, unknown>>;
}

export async function executeJob(job: CronJob) {
  const db = getDb();
  const startedAt = new Date();

  const [runRecord] = await db
    .insert(cronRuns)
    .values({
      jobName: job.name,
      status: 'running',
      startedAt,
    })
    .returning();

  if (!runRecord) {
    throw new Error(`Failed to create cron_runs record for job "${job.name}"`);
  }

  try {
    const details = await job.run();
    const finishedAt = new Date();

    const [completed] = await db
      .update(cronRuns)
      .set({
        status: 'success',
        details,
        finishedAt,
      })
      .where(eq(cronRuns.id, runRecord.id))
      .returning();

    console.log(
      `[cron] ${job.name} succeeded in ${finishedAt.getTime() - startedAt.getTime()}ms`,
      details,
    );
    return completed;
  } catch (error) {
    const finishedAt = new Date();
    const errorMessage = error instanceof Error ? error.message : String(error);

    await db
      .update(cronRuns)
      .set({
        status: 'failed',
        errorMessage,
        finishedAt,
      })
      .where(eq(cronRuns.id, runRecord.id));

    console.error(`[cron] ${job.name} failed:`, errorMessage);
    throw error;
  }
}
