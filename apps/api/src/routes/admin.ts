import { zValidator } from "@hono/zod-validator";
import { cronRuns, getDb, notes, users } from "@vibe-kit/db";
import { paginationQuerySchema } from "@vibe-kit/shared";
import { count, desc } from "drizzle-orm";
import { Hono } from "hono";
import { type AdminAuthVariables, requireAdminAuth } from "../middleware/auth";

export const adminRoutes = new Hono<{ Variables: AdminAuthVariables }>()
  .use("*", requireAdminAuth)
  .get("/stats", async (c) => {
    const db = getDb();
    const [[userStats], [noteStats], latestRuns] = await Promise.all([
      db.select({ total: count() }).from(users),
      db.select({ total: count() }).from(notes),
      db.select().from(cronRuns).orderBy(desc(cronRuns.startedAt)).limit(1),
    ]);

    return c.json({
      totalWebUsers: Number(userStats?.total ?? 0),
      totalNotes: Number(noteStats?.total ?? 0),
      latestCronRun: latestRuns[0] ?? null,
    });
  })
  .get("/users", zValidator("query", paginationQuerySchema), async (c) => {
    const { page, limit } = c.req.valid("query");
    const offset = (page - 1) * limit;
    const db = getDb();

    const [items, [totalRow]] = await Promise.all([
      db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          emailVerified: users.emailVerified,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ total: count() }).from(users),
    ]);

    return c.json({
      items,
      pagination: {
        page,
        limit,
        total: Number(totalRow?.total ?? 0),
      },
    });
  })
  .get("/cron-runs", zValidator("query", paginationQuerySchema), async (c) => {
    const { page, limit } = c.req.valid("query");
    const offset = (page - 1) * limit;
    const db = getDb();

    const [items, [totalRow]] = await Promise.all([
      db.select().from(cronRuns).orderBy(desc(cronRuns.startedAt)).limit(limit).offset(offset),
      db.select({ total: count() }).from(cronRuns),
    ]);

    return c.json({
      items,
      pagination: {
        page,
        limit,
        total: Number(totalRow?.total ?? 0),
      },
    });
  });
