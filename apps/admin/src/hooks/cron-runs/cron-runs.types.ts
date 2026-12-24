import type { InferResponseType } from 'hono/client';
import type { apiClient } from '../../lib/api-client';

export type CronRunsResponse = InferResponseType<
  (typeof apiClient.api.admin)['cron-runs']['$get'],
  200
>;
export type CronRunItem = CronRunsResponse['items'][number];

export interface CronRunsQueryParams {
  page?: number;
  limit?: number;
}
