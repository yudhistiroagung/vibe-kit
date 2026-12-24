import { beforeEach, describe, expect, test } from 'bun:test';
import { createFakeServices, createTestApp } from './helpers';

describe('health routes', () => {
  let services: ReturnType<typeof createFakeServices>;
  let app: ReturnType<typeof createTestApp>;

  beforeEach(() => {
    services = createFakeServices();
    app = createTestApp(services);
  });

  test('GET /api/health returns 200 when database is connected', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok', database: 'connected' });
  });

  test('GET /api/health returns 503 when database is disconnected', async () => {
    services.healthService.check.mockImplementationOnce(async () => ({
      status: 'error',
      database: 'disconnected',
      message: 'connection refused',
    }));

    const res = await app.request('/api/health');
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      status: 'error',
      database: 'disconnected',
      message: 'connection refused',
    });
  });
});
