import type { InferResponseType } from 'hono/client';
import type { apiClient } from '../../lib/api-client';

export type AdminUsersResponse = InferResponseType<typeof apiClient.api.admin.users.$get, 200>;
export type AdminUserItem = AdminUsersResponse['items'][number];

export interface AdminUsersQueryParams {
  page?: number;
  limit?: number;
}
