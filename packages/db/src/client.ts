import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema/index';

export type Database = ReturnType<typeof createDb>['db'];

export function createDb(databaseUrl?: string) {
  const connectionString = databaseUrl ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required to connect to PostgreSQL');
  }

  const pool = new Pool({ connectionString });
  const db = drizzle(pool, { schema });
  return { db, pool };
}

let singleton: ReturnType<typeof createDb> | null = null;

export function getDb() {
  if (!singleton) {
    singleton = createDb();
  }
  return singleton.db;
}

export async function closeDb() {
  if (singleton) {
    await singleton.pool.end();
    singleton = null;
  }
}
