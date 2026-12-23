import { createMiddleware } from "hono/factory";
import { type AdminSession, adminAuth } from "../auth/admin-auth";
import { type WebSession, webAuth } from "../auth/web-auth";

export type WebAuthVariables = {
  webUser: WebSession["user"];
  webSession: WebSession["session"];
};

export type AdminAuthVariables = {
  adminUser: AdminSession["user"];
  adminSession: AdminSession["session"];
};

export const requireWebAuth = createMiddleware<{ Variables: WebAuthVariables }>(async (c, next) => {
  const session = await webAuth.api.getSession({ headers: c.req.raw.headers });
  if (!session) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  c.set("webUser", session.user);
  c.set("webSession", session.session);
  await next();
});

export const requireAdminAuth = createMiddleware<{ Variables: AdminAuthVariables }>(
  async (c, next) => {
    const session = await adminAuth.api.getSession({ headers: c.req.raw.headers });
    if (!session) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    c.set("adminUser", session.user);
    c.set("adminSession", session.session);
    await next();
  },
);
