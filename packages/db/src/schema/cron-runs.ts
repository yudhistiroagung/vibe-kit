import { jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export type CronRunStatus = "running" | "success" | "failed";

export const cronRuns = pgTable("cron_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  jobName: text("job_name").notNull(),
  status: text("status").$type<CronRunStatus>().notNull(),
  details: jsonb("details").$type<Record<string, unknown>>(),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});
