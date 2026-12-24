import { createMiddleware } from 'hono/factory';
import type { Services } from '../container';

export type ServiceVariables = Services;

/** Injects every service into the request context so handlers can read them via `c.var`. */
export const injectServices = (services: Services) =>
  createMiddleware<{ Variables: ServiceVariables }>(async (c, next) => {
    for (const key of Object.keys(services) as (keyof Services)[]) {
      c.set(key, services[key] as never);
    }
    await next();
  });
