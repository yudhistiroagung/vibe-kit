import { adminSessions, getDb, sessions } from "@vibe-kit/db";
import { lt } from "drizzle-orm";
import { env } from "../env";
import type { CronJob } from "../runner";

export const cleanupExpiredSessionsJob: CronJob = {
  name: "cleanup-expired-sessions",
  schedule: env.CRON_CLEANUP_SCHEDULE,
  description: "Deletes expired rows from web sessions and admin_sessions",
  run: async () => {
    const db = getDb();
    const now = new Date();

    const [deletedWeb, deletedAdmin] = await Promise.all([
      db.delete(sessions).where(lt(sessions.expiresAt, now)).returning({ id: sessions.id }),
      db
        .delete(adminSessions)
        .where(lt(adminSessions.expiresAt, now))
        .returning({ id: adminSessions.id }),
    ]);

    return {
      deletedWebSessions: deletedWeb.length,
      deletedAdminSessions: deletedAdmin.length,
    };
  },
};
