import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function parseDotEnv(content: string): Record<string, string> {
  const values: Record<string, string> = {};

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const normalized = line.startsWith('export ') ? line.slice('export '.length).trim() : line;
    const eqIndex = normalized.indexOf('=');
    if (eqIndex <= 0) continue;

    const key = normalized.slice(0, eqIndex).trim();
    let value = normalized.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    values[key] = value;
  }

  return values;
}

export function validateDevEnv(envPath: string): void {
  if (!existsSync(envPath)) {
    throw new Error(
      `Missing .env file at ${envPath}. Copy .env.example to .env and fill in the required values.`,
    );
  }

  const values = parseDotEnv(readFileSync(envPath, 'utf8'));
  const errors: string[] = [];

  const requireNonEmpty = (key: string) => {
    if (!values[key] || values[key].trim().length === 0) {
      errors.push(`${key}: required in .env`);
    }
  };

  requireNonEmpty('POSTGRES_USER');
  requireNonEmpty('POSTGRES_PASSWORD');
  requireNonEmpty('POSTGRES_DB');

  const rawPort = values.POSTGRES_PORT?.trim();
  if (!rawPort) {
    errors.push('POSTGRES_PORT: required in .env');
  } else {
    const port = Number(rawPort);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      errors.push('POSTGRES_PORT: must be an integer between 1 and 65535');
    }
  }

  const databaseUrl = values.DATABASE_URL?.trim();
  if (!databaseUrl) {
    errors.push('DATABASE_URL: required in .env');
  } else {
    try {
      new URL(databaseUrl);
    } catch {
      errors.push('DATABASE_URL: must be a valid URL');
    }
  }

  for (const secretKey of ['BETTER_AUTH_SECRET', 'ADMIN_AUTH_SECRET'] as const) {
    const secret = values[secretKey]?.trim();
    if (!secret) {
      errors.push(`${secretKey}: required in .env`);
    } else if (secret.length < 16) {
      errors.push(`${secretKey}: must be at least 16 characters`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Invalid .env configuration:\n  - ${errors.join('\n  - ')}`);
  }
}

if (import.meta.main) {
  const envPath = join(import.meta.dir, '..', '.env');
  validateDevEnv(envPath);
}
