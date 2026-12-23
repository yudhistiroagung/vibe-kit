import { mock } from "bun:test";
import { Hono } from "hono";
import type { AdminSession } from "../../auth/admin-auth";
import type { WebSession } from "../../auth/web-auth";
import type { Services } from "../../container";
import { injectServices } from "../../middleware/services";
import type { CronRun } from "../../repositories/cron-runs.repository";
import type { Note } from "../../repositories/notes.repository";
import type { IAdminService } from "../../services/admin.service";
import type { HealthStatus, IHealthService } from "../../services/health.service";
import type { INotesService } from "../../services/notes.service";
import type { ISessionService } from "../../services/session.service";
import { routes } from "../routes.gen";

export const now = new Date("2026-01-01T00:00:00.000Z");
export const NOTE_ID = "11111111-1111-4111-8111-111111111111";

/** Header used by the fake session service to decide who is signed in. */
export const WEB_USER_HEADER = "x-test-web-user";
export const ADMIN_USER_HEADER = "x-test-admin-user";

export function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: NOTE_ID,
    userId: "user-1",
    title: "Title",
    content: "Content",
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

export const cronRun: CronRun = {
  id: "22222222-2222-4222-8222-222222222222",
  jobName: "cleanup",
  status: "success",
  details: null,
  errorMessage: null,
  startedAt: now,
  finishedAt: now,
};

export function createFakeServices() {
  const sessionService = {
    getWebSession: mock(async (headers: Headers) => {
      const userId = headers.get(WEB_USER_HEADER);
      return userId ? ({ user: { id: userId }, session: {} } as WebSession) : null;
    }),
    getAdminSession: mock(async (headers: Headers) => {
      const userId = headers.get(ADMIN_USER_HEADER);
      return userId ? ({ user: { id: userId }, session: {} } as AdminSession) : null;
    }),
  } satisfies ISessionService;

  const healthService = {
    check: mock(async (): Promise<HealthStatus> => ({ status: "ok", database: "connected" })),
  } satisfies IHealthService;

  const notesService = {
    listForUser: mock(async (userId: string) => [makeNote({ userId })]),
    create: mock(async (userId: string, input: { title: string; content: string }) =>
      makeNote({ userId, ...input }),
    ),
    update: mock(async (): Promise<Note | null> => makeNote({ title: "Updated" })),
    delete: mock(async (_userId: string, id: string): Promise<{ id: string } | null> => ({ id })),
  } satisfies INotesService;

  const adminService = {
    getStats: mock(async () => ({ totalWebUsers: 2, totalNotes: 5, latestCronRun: cronRun })),
    listUsers: mock(async (query: { page: number; limit: number }) => ({
      items: [],
      pagination: { ...query, total: 0 },
    })),
    listCronRuns: mock(async (query: { page: number; limit: number }) => ({
      items: [cronRun],
      pagination: { ...query, total: 1 },
    })),
  } satisfies IAdminService;

  return { sessionService, healthService, notesService, adminService } satisfies Services;
}

/** Builds a DB-free app that mounts all generated routes with fake services injected. */
export function createTestApp(services: Services) {
  return new Hono().use("*", injectServices(services)).route("/api", routes);
}
