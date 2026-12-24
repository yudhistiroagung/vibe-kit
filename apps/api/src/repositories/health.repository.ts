import type { Database } from '@vibe-kit/db';
import { sql } from 'drizzle-orm';

export interface IHealthRepository {
  ping(): Promise<void>;
}

export class HealthRepository implements IHealthRepository {
  constructor(private readonly db: Database) {}

  async ping(): Promise<void> {
    await this.db.execute(sql`SELECT 1`);
  }
}
