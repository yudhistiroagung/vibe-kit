import type { CronJob } from '../runner';
import { cleanupExpiredSessionsJob } from './cleanup-expired-sessions';

export const jobs: Record<string, CronJob> = {
  [cleanupExpiredSessionsJob.name]: cleanupExpiredSessionsJob,
};
