import { parseEnv } from '@vibe-kit/shared';
import { z } from 'zod';

const cronEnvSchema = z.object({
  DATABASE_URL: z.string().url(),
  CRON_CLEANUP_SCHEDULE: z.string().trim().min(1).default('0 * * * *'),
});

export const env = parseEnv(cronEnvSchema);
