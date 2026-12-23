import type { AdminSession, adminAuth } from "../auth/admin-auth";
import type { WebSession, webAuth } from "../auth/web-auth";

export interface ISessionService {
  getWebSession(headers: Headers): Promise<WebSession | null>;
  getAdminSession(headers: Headers): Promise<AdminSession | null>;
}

/** Resolves sessions from the two strictly isolated Better Auth instances. */
export class SessionService implements ISessionService {
  constructor(
    private readonly web: typeof webAuth,
    private readonly admin: typeof adminAuth,
  ) {}

  getWebSession(headers: Headers): Promise<WebSession | null> {
    return this.web.api.getSession({ headers });
  }

  getAdminSession(headers: Headers): Promise<AdminSession | null> {
    return this.admin.api.getSession({ headers });
  }
}
