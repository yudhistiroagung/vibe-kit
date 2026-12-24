import { type Database, getDb } from '@vibe-kit/db';
import { adminAuth } from './auth/admin-auth';
import { webAuth } from './auth/web-auth';
import { CronRunsRepository } from './repositories/cron-runs.repository';
import { HealthRepository } from './repositories/health.repository';
import { NotesRepository } from './repositories/notes.repository';
import { UsersRepository } from './repositories/users.repository';
import { AdminService, type IAdminService } from './services/admin.service';
import { HealthService, type IHealthService } from './services/health.service';
import { type INotesService, NotesService } from './services/notes.service';
import { type ISessionService, SessionService } from './services/session.service';

/**
 * Everything injected into the request context via `c.set` / `c.var`.
 * Typed against interfaces so tests can supply fakes.
 */
export type Services = {
  sessionService: ISessionService;
  healthService: IHealthService;
  notesService: INotesService;
  adminService: IAdminService;
};

/** Composition root: wires repositories (DB access) into services (business logic). */
export function createServices(db: Database = getDb()): Services {
  const healthRepository = new HealthRepository(db);
  const notesRepository = new NotesRepository(db);
  const usersRepository = new UsersRepository(db);
  const cronRunsRepository = new CronRunsRepository(db);

  return {
    sessionService: new SessionService(webAuth, adminAuth),
    healthService: new HealthService(healthRepository),
    notesService: new NotesService(notesRepository),
    adminService: new AdminService(usersRepository, notesRepository, cronRunsRepository),
  };
}
