import { afterAll, describe, expect, test } from 'bun:test';
import { adminUsers, closeDb, getDb, notes, users } from '@vibe-kit/db';
import { eq, inArray } from 'drizzle-orm';
import { app } from '../app';

const seedAdminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@example.com';
const seedAdminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMeAdmin123!';

const userAEmail = `alice-${Date.now()}@example.com`;
const userBEmail = `bob-${Date.now()}@example.com`;
const password = 'StrongPassword123!';

function extractCookieHeader(response: Response): string {
  const cookies = response.headers.getSetCookie?.() ?? [];
  if (cookies.length > 0) {
    return cookies.map((cookie) => cookie.split(';')[0]).join('; ');
  }
  const single = response.headers.get('set-cookie');
  return single ? (single.split(';')[0] ?? '') : '';
}

afterAll(async () => {
  const db = getDb();
  const createdUsers = await db
    .select({ id: users.id })
    .from(users)
    .where(inArray(users.email, [userAEmail, userBEmail]));
  if (createdUsers.length > 0) {
    const ids = createdUsers.map((u) => u.id);
    await db.delete(notes).where(inArray(notes.userId, ids));
    await db.delete(users).where(inArray(users.id, ids));
  }
  await closeDb();
});

describe('apps/api integration', () => {
  let webCookieA = '';
  let webCookieB = '';
  let adminCookie = '';
  let userANoteId = '';

  test('GET /api/health returns 200 and connected database', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string; database: string };
    expect(body).toEqual({ status: 'ok', database: 'connected' });
  });

  test('CORS echoes allowed origins and omits unlisted origins', async () => {
    const allowed = await app.request('/api/health', {
      headers: { Origin: 'http://localhost:5173' },
    });
    expect(allowed.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
    expect(allowed.headers.get('access-control-allow-credentials')).toBe('true');

    const blocked = await app.request('/api/health', {
      headers: { Origin: 'https://evil.example.com' },
    });
    expect(blocked.headers.get('access-control-allow-origin')).toBeNull();
  });

  test('web signup creates isolated web cookie', async () => {
    const resA = await app.request('/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
      body: JSON.stringify({ name: 'Alice', email: userAEmail, password }),
    });
    expect(resA.status).toBe(200);
    webCookieA = extractCookieHeader(resA);
    expect(webCookieA).toContain('web.session_token=');

    const resB = await app.request('/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
      body: JSON.stringify({ name: 'Bob', email: userBEmail, password }),
    });
    expect(resB.status).toBe(200);
    webCookieB = extractCookieHeader(resB);

    const adminMatch = await getDb()
      .select({ id: adminUsers.id })
      .from(adminUsers)
      .where(eq(adminUsers.email, userAEmail));
    expect(adminMatch).toHaveLength(0);
  });

  test('admin public signup is rejected and web credentials cannot sign into admin', async () => {
    const signup = await app.request('/api/admin/auth/sign-up/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5174' },
      body: JSON.stringify({
        name: 'Attacker',
        email: `attacker-${Date.now()}@example.com`,
        password,
      }),
    });
    expect([400, 403, 404]).toContain(signup.status);

    const crossLogin = await app.request('/api/admin/auth/sign-in/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5174' },
      body: JSON.stringify({ email: userAEmail, password }),
    });
    expect(crossLogin.status).toBe(401);
  });

  test('seeded admin can sign in and receives admin-prefixed cookie', async () => {
    const res = await app.request('/api/admin/auth/sign-in/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5174' },
      body: JSON.stringify({ email: seedAdminEmail, password: seedAdminPassword }),
    });
    expect(res.status).toBe(200);
    adminCookie = extractCookieHeader(res);
    expect(adminCookie).toContain('admin.session_token=');
  });

  test('strict middleware isolation rejects cross-pool cookies', async () => {
    const webOnAdmin = await app.request('/api/admin/stats', {
      headers: { Cookie: webCookieA },
    });
    expect(webOnAdmin.status).toBe(401);

    const adminOnWeb = await app.request('/api/v1/notes', {
      headers: { Cookie: adminCookie },
    });
    expect(adminOnWeb.status).toBe(401);
  });

  test('notes CRUD validates input and isolates ownership across users', async () => {
    const invalid = await app.request('/api/v1/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: webCookieA },
      body: JSON.stringify({ title: '   ', content: '' }),
    });
    expect(invalid.status).toBe(400);

    const createdRes = await app.request('/api/v1/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: webCookieA },
      body: JSON.stringify({ title: 'First note', content: 'Hello world' }),
    });
    expect(createdRes.status).toBe(201);
    const createdBody = (await createdRes.json()) as { item: { id: string; title: string } };
    userANoteId = createdBody.item.id;
    expect(createdBody.item.title).toBe('First note');

    const crossUpdate = await app.request(`/api/v1/notes/${userANoteId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: webCookieB },
      body: JSON.stringify({ title: 'Hijacked' }),
    });
    expect(crossUpdate.status).toBe(404);

    const crossDelete = await app.request(`/api/v1/notes/${userANoteId}`, {
      method: 'DELETE',
      headers: { Cookie: webCookieB },
    });
    expect(crossDelete.status).toBe(404);

    const updateRes = await app.request(`/api/v1/notes/${userANoteId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: webCookieA },
      body: JSON.stringify({ title: 'Updated note' }),
    });
    expect(updateRes.status).toBe(200);

    const listRes = await app.request('/api/v1/notes', {
      headers: { Cookie: webCookieA },
    });
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as { items: Array<{ id: string; title: string }> };
    expect(listBody.items.some((n) => n.id === userANoteId && n.title === 'Updated note')).toBe(
      true,
    );

    const deleteRes = await app.request(`/api/v1/notes/${userANoteId}`, {
      method: 'DELETE',
      headers: { Cookie: webCookieA },
    });
    expect(deleteRes.status).toBe(200);
  });

  test('admin endpoints return stats, sanitized web users, and cron runs', async () => {
    const statsRes = await app.request('/api/admin/stats', {
      headers: { Cookie: adminCookie },
    });
    expect(statsRes.status).toBe(200);
    const stats = (await statsRes.json()) as { totalWebUsers: number; totalNotes: number };
    expect(stats.totalWebUsers).toBeGreaterThanOrEqual(2);

    const usersRes = await app.request('/api/admin/users?page=1&limit=10', {
      headers: { Cookie: adminCookie },
    });
    expect(usersRes.status).toBe(200);
    const usersBody = (await usersRes.json()) as {
      items: Array<Record<string, unknown>>;
    };
    expect(usersBody.items.length).toBeGreaterThanOrEqual(2);
    expect(usersBody.items[0]).not.toHaveProperty('password');

    const cronRes = await app.request('/api/admin/cron-runs?page=1&limit=10', {
      headers: { Cookie: adminCookie },
    });
    expect(cronRes.status).toBe(200);
  });
});
