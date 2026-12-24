import { beforeEach, describe, expect, mock, test } from 'bun:test';
import type { PageRequest } from '../../lib/pagination';
import type { CronRun, ICronRunsRepository } from '../../repositories/cron-runs.repository';
import type { INotesRepository } from '../../repositories/notes.repository';
import type { IUsersRepository, UserSummary } from '../../repositories/users.repository';
import { AdminService } from '../admin.service';

const now = new Date('2026-01-01T00:00:00.000Z');

const user: UserSummary = {
  id: 'user-1',
  name: 'Alice',
  email: 'alice@example.com',
  emailVerified: false,
  createdAt: now,
};

const cronRun: CronRun = {
  id: '22222222-2222-2222-2222-222222222222',
  jobName: 'cleanup',
  status: 'success',
  details: null,
  errorMessage: null,
  startedAt: now,
  finishedAt: now,
};

function createFakes() {
  const usersRepository = {
    list: mock(async (_page: PageRequest) => [user]),
    countAll: mock(async () => 42),
  } satisfies IUsersRepository;

  const notesRepository = {
    findAllByUser: mock(async () => []),
    create: mock(async () => {
      throw new Error('not used');
    }),
    updateForUser: mock(async () => null),
    deleteForUser: mock(async () => null),
    countAll: mock(async () => 7),
  } satisfies INotesRepository;

  const cronRunsRepository = {
    list: mock(async (_page: PageRequest) => [cronRun]),
    findLatest: mock(async (): Promise<CronRun | null> => cronRun),
    countAll: mock(async () => 3),
  } satisfies ICronRunsRepository;

  return { usersRepository, notesRepository, cronRunsRepository };
}

describe('AdminService', () => {
  let fakes: ReturnType<typeof createFakes>;
  let service: AdminService;

  beforeEach(() => {
    fakes = createFakes();
    service = new AdminService(
      fakes.usersRepository,
      fakes.notesRepository,
      fakes.cronRunsRepository,
    );
  });

  test('getStats aggregates counts and latest cron run', async () => {
    expect(await service.getStats()).toEqual({
      totalWebUsers: 42,
      totalNotes: 7,
      latestCronRun: cronRun,
    });
  });

  test('getStats returns null latestCronRun when none exist', async () => {
    fakes.cronRunsRepository.findLatest.mockImplementationOnce(async () => null);
    const stats = await service.getStats();
    expect(stats.latestCronRun).toBeNull();
  });

  test('listUsers converts page/limit to offset and builds pagination', async () => {
    const result = await service.listUsers({ page: 3, limit: 10 });
    expect(fakes.usersRepository.list).toHaveBeenCalledWith({ limit: 10, offset: 20 });
    expect(result).toEqual({
      items: [user],
      pagination: { page: 3, limit: 10, total: 42 },
    });
  });

  test('listCronRuns converts page/limit to offset and builds pagination', async () => {
    const result = await service.listCronRuns({ page: 1, limit: 20 });
    expect(fakes.cronRunsRepository.list).toHaveBeenCalledWith({ limit: 20, offset: 0 });
    expect(result).toEqual({
      items: [cronRun],
      pagination: { page: 1, limit: 20, total: 3 },
    });
  });
});
