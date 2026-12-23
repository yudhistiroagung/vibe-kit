import { afterAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { adminSessions, adminUsers, closeDb, cronRuns, getDb, sessions, users } from "@vibe-kit/db";
import { eq, inArray } from "drizzle-orm";
import { cleanupExpiredSessionsJob } from "../jobs/cleanup-expired-sessions";
import { executeJob } from "../runner";

const testWebUserId = `cron-test-web-${randomUUID()}`;
const testAdminUserId = `cron-test-admin-${randomUUID()}`;
const activeWebSessionId = `active-web-${randomUUID()}`;
const expiredWebSessionId = `expired-web-${randomUUID()}`;
const activeAdminSessionId = `active-admin-${randomUUID()}`;
const expiredAdminSessionId = `expired-admin-${randomUUID()}`;
let createdRunId = "";

afterAll(async () => {
  const db = getDb();
  if (createdRunId) {
    await db.delete(cronRuns).where(eq(cronRuns.id, createdRunId));
  }
  await db.delete(sessions).where(inArray(sessions.id, [activeWebSessionId, expiredWebSessionId]));
  await db
    .delete(adminSessions)
    .where(inArray(adminSessions.id, [activeAdminSessionId, expiredAdminSessionId]));
  await db.delete(users).where(eq(users.id, testWebUserId));
  await db.delete(adminUsers).where(eq(adminUsers.id, testAdminUserId));
  await closeDb();
});

describe("cleanup-expired-sessions job", () => {
  test("deletes only expired web/admin sessions and logs success in cron_runs", async () => {
    const db = getDb();
    const past = new Date(Date.now() - 60 * 60 * 1000);
    const future = new Date(Date.now() + 60 * 60 * 1000);

    await db.insert(users).values({
      id: testWebUserId,
      name: "Cron Web Test",
      email: `${testWebUserId}@example.com`,
      emailVerified: true,
    });
    await db.insert(adminUsers).values({
      id: testAdminUserId,
      name: "Cron Admin Test",
      email: `${testAdminUserId}@example.com`,
      emailVerified: true,
    });

    await db.insert(sessions).values([
      {
        id: expiredWebSessionId,
        token: `tok-${expiredWebSessionId}`,
        expiresAt: past,
        userId: testWebUserId,
      },
      {
        id: activeWebSessionId,
        token: `tok-${activeWebSessionId}`,
        expiresAt: future,
        userId: testWebUserId,
      },
    ]);

    await db.insert(adminSessions).values([
      {
        id: expiredAdminSessionId,
        token: `tok-${expiredAdminSessionId}`,
        expiresAt: past,
        userId: testAdminUserId,
      },
      {
        id: activeAdminSessionId,
        token: `tok-${activeAdminSessionId}`,
        expiresAt: future,
        userId: testAdminUserId,
      },
    ]);

    const run = await executeJob(cleanupExpiredSessionsJob);
    expect(run).toBeDefined();
    createdRunId = run?.id ?? "";
    expect(run?.status).toBe("success");
    expect(Number(run?.details?.deletedWebSessions ?? 0)).toBeGreaterThanOrEqual(1);
    expect(Number(run?.details?.deletedAdminSessions ?? 0)).toBeGreaterThanOrEqual(1);

    const remainingWeb = await db
      .select({ id: sessions.id })
      .from(sessions)
      .where(eq(sessions.userId, testWebUserId));
    expect(remainingWeb.map((r) => r.id)).toEqual([activeWebSessionId]);

    const remainingAdmin = await db
      .select({ id: adminSessions.id })
      .from(adminSessions)
      .where(eq(adminSessions.userId, testAdminUserId));
    expect(remainingAdmin.map((r) => r.id)).toEqual([activeAdminSessionId]);
  });

  test("records failed status in cron_runs when job throws", async () => {
    const db = getDb();
    let failedRunError = false;
    try {
      await executeJob({
        name: "failing-test-job",
        schedule: "0 0 * * *",
        description: "Test failure",
        run: async () => {
          throw new Error("Simulated failure");
        },
      });
    } catch {
      failedRunError = true;
    }

    expect(failedRunError).toBe(true);
    const [failedRow] = await db
      .select()
      .from(cronRuns)
      .where(eq(cronRuns.jobName, "failing-test-job"));
    expect(failedRow?.status).toBe("failed");
    expect(failedRow?.errorMessage).toBe("Simulated failure");
    if (failedRow) {
      await db.delete(cronRuns).where(eq(cronRuns.id, failedRow.id));
    }
  });
});
