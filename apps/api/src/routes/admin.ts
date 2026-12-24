import { zValidator } from '@hono/zod-validator';
import { paginationQuerySchema } from '@vibe-kit/shared';
import { Hono } from 'hono';
import { type AdminAuthVariables, requireAdminAuth } from '../middleware/auth';
import type { ServiceVariables } from '../middleware/services';

export default new Hono<{ Variables: ServiceVariables & AdminAuthVariables }>()
  .use('*', requireAdminAuth)
  .get('/stats', async (c) => {
    return c.json(await c.var.adminService.getStats());
  })
  .get('/users', zValidator('query', paginationQuerySchema), async (c) => {
    return c.json(await c.var.adminService.listUsers(c.req.valid('query')));
  })
  .get('/cron-runs', zValidator('query', paginationQuerySchema), async (c) => {
    return c.json(await c.var.adminService.listCronRuns(c.req.valid('query')));
  });
