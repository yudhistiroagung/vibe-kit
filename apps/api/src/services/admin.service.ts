import type { PaginationQuery } from '@vibe-kit/shared';
import { type Paginated, toPageRequest, toPaginated } from '../lib/pagination';
import type { CronRun, ICronRunsRepository } from '../repositories/cron-runs.repository';
import type { INotesRepository } from '../repositories/notes.repository';
import type { IUsersRepository, UserSummary } from '../repositories/users.repository';

export type AdminStats = {
  totalWebUsers: number;
  totalNotes: number;
  latestCronRun: CronRun | null;
};

export interface IAdminService {
  getStats(): Promise<AdminStats>;
  listUsers(query: PaginationQuery): Promise<Paginated<UserSummary>>;
  listCronRuns(query: PaginationQuery): Promise<Paginated<CronRun>>;
}

export class AdminService implements IAdminService {
  constructor(
    private readonly usersRepository: IUsersRepository,
    private readonly notesRepository: INotesRepository,
    private readonly cronRunsRepository: ICronRunsRepository,
  ) {}

  async getStats(): Promise<AdminStats> {
    const [totalWebUsers, totalNotes, latestCronRun] = await Promise.all([
      this.usersRepository.countAll(),
      this.notesRepository.countAll(),
      this.cronRunsRepository.findLatest(),
    ]);
    return { totalWebUsers, totalNotes, latestCronRun };
  }

  async listUsers(query: PaginationQuery): Promise<Paginated<UserSummary>> {
    const [items, total] = await Promise.all([
      this.usersRepository.list(toPageRequest(query)),
      this.usersRepository.countAll(),
    ]);
    return toPaginated(items, total, query);
  }

  async listCronRuns(query: PaginationQuery): Promise<Paginated<CronRun>> {
    const [items, total] = await Promise.all([
      this.cronRunsRepository.list(toPageRequest(query)),
      this.cronRunsRepository.countAll(),
    ]);
    return toPaginated(items, total, query);
  }
}
