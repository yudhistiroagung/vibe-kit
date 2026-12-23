import { type Database, cronRuns } from "@vibe-kit/db";
import { count, desc } from "drizzle-orm";
import type { PageRequest } from "../lib/pagination";

export type CronRun = typeof cronRuns.$inferSelect;

export interface ICronRunsRepository {
  list(page: PageRequest): Promise<CronRun[]>;
  findLatest(): Promise<CronRun | null>;
  countAll(): Promise<number>;
}

export class CronRunsRepository implements ICronRunsRepository {
  constructor(private readonly db: Database) {}

  async list({ limit, offset }: PageRequest): Promise<CronRun[]> {
    return this.db
      .select()
      .from(cronRuns)
      .orderBy(desc(cronRuns.startedAt))
      .limit(limit)
      .offset(offset);
  }

  async findLatest(): Promise<CronRun | null> {
    const [latest] = await this.db
      .select()
      .from(cronRuns)
      .orderBy(desc(cronRuns.startedAt))
      .limit(1);
    return latest ?? null;
  }

  async countAll(): Promise<number> {
    const [row] = await this.db.select({ total: count() }).from(cronRuns);
    return Number(row?.total ?? 0);
  }
}
