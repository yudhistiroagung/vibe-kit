import { beforeEach, describe, expect, test } from 'bun:test';
import { ADMIN_USER_HEADER, WEB_USER_HEADER, createFakeServices, createTestApp } from './helpers';

describe('admin routes', () => {
  let services: ReturnType<typeof createFakeServices>;
  let app: ReturnType<typeof createTestApp>;
  const auth = { [ADMIN_USER_HEADER]: 'admin-1' };

  beforeEach(() => {
    services = createFakeServices();
    app = createTestApp(services);
  });

  test('rejects unauthenticated requests', async () => {
    const res = await app.request('/api/admin/stats');
    expect(res.status).toBe(401);
    expect(services.adminService.getStats).not.toHaveBeenCalled();
  });

  test('rejects web sessions on admin routes', async () => {
    const res = await app.request('/api/admin/stats', {
      headers: { [WEB_USER_HEADER]: 'user-1' },
    });
    expect(res.status).toBe(401);
  });

  test('GET /stats returns service stats', async () => {
    const res = await app.request('/api/admin/stats', { headers: auth });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { totalWebUsers: number; totalNotes: number };
    expect(body.totalWebUsers).toBe(2);
    expect(body.totalNotes).toBe(5);
  });

  test('GET /users applies pagination defaults', async () => {
    const res = await app.request('/api/admin/users', { headers: auth });
    expect(res.status).toBe(200);
    expect(services.adminService.listUsers).toHaveBeenCalledWith({ page: 1, limit: 20 });
  });

  test('GET /users rejects out-of-range limits', async () => {
    const res = await app.request('/api/admin/users?limit=500', { headers: auth });
    expect(res.status).toBe(400);
    expect(services.adminService.listUsers).not.toHaveBeenCalled();
  });

  test('GET /cron-runs passes parsed pagination to the service', async () => {
    const res = await app.request('/api/admin/cron-runs?page=2&limit=5', { headers: auth });
    expect(res.status).toBe(200);
    expect(services.adminService.listCronRuns).toHaveBeenCalledWith({ page: 2, limit: 5 });
  });
});
