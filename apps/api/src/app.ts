import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { adminAuth } from './auth/admin-auth';
import { webAuth } from './auth/web-auth';
import { type Services, createServices } from './container';
import { env } from './env';
import { injectServices } from './middleware/services';
import { routes } from './routes/routes.gen';

export function createApp(services: Services = createServices()) {
  const app = new Hono();

  app.use(
    '/api/*',
    cors({
      origin: (origin) => (origin && env.corsOrigins.includes(origin) ? origin : ''),
      credentials: true,
      allowMethods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization'],
    }),
  );

  // Strictly isolated auth endpoints
  app.on(['POST', 'GET'], '/api/auth/*', (c) => webAuth.handler(c.req.raw));

  // Belt-and-suspenders guard in addition to disableSignUp: true
  app.all('/api/admin/auth/sign-up/*', (c) =>
    c.json({ error: 'Public admin signup is disabled' }, 403),
  );
  app.on(['POST', 'GET'], '/api/admin/auth/*', (c) => adminAuth.handler(c.req.raw));

  // Make services available to every route handler via `c.var`
  app.use('/api/*', injectServices(services));

  // Every file in src/routes is mounted under /api (see scripts/generate-routes.ts)
  return app.route('/api', routes);
}

export const app = createApp();

export type AppType = typeof app;
