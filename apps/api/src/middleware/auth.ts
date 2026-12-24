import { createMiddleware } from 'hono/factory';
import type { AdminSession } from '../auth/admin-auth';
import type { WebSession } from '../auth/web-auth';
import type { ServiceVariables } from './services';

export type WebAuthVariables = {
  webUser: WebSession['user'];
  webSession: WebSession['session'];
};

export type AdminAuthVariables = {
  adminUser: AdminSession['user'];
  adminSession: AdminSession['session'];
};

export const requireWebAuth = createMiddleware<{
  Variables: ServiceVariables & WebAuthVariables;
}>(async (c, next) => {
  const session = await c.var.sessionService.getWebSession(c.req.raw.headers);
  if (!session) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  c.set('webUser', session.user);
  c.set('webSession', session.session);
  await next();
});

export const requireAdminAuth = createMiddleware<{
  Variables: ServiceVariables & AdminAuthVariables;
}>(async (c, next) => {
  const session = await c.var.sessionService.getAdminSession(c.req.raw.headers);
  if (!session) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  c.set('adminUser', session.user);
  c.set('adminSession', session.session);
  await next();
});
