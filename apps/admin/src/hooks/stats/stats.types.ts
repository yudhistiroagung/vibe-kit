import type { InferResponseType } from 'hono/client';
import type { apiClient } from '../../lib/api-client';

export type AdminStatsResponse = InferResponseType<typeof apiClient.api.admin.stats.$get, 200>;
