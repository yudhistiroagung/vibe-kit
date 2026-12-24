import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../lib/api-client';
import { renderWithQueryClient } from '../../test/test-utils';
import { Dashboard } from './Dashboard';

vi.mock('../../lib/api-client', () => ({
  apiClient: {
    api: {
      admin: {
        stats: { $get: vi.fn() },
        users: { $get: vi.fn() },
        'cron-runs': { $get: vi.fn() },
      },
    },
  },
}));

describe('Dashboard', () => {
  const getStatsMock = vi.mocked(apiClient.api.admin.stats.$get);
  const getUsersMock = vi.mocked(apiClient.api.admin.users.$get);
  const getCronRunsMock = vi.mocked(apiClient.api.admin['cron-runs'].$get);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders stats, registered users, and cron runs', async () => {
    getStatsMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        totalWebUsers: 42,
        totalNotes: 128,
        latestCronRun: {
          id: 'run-1',
          jobName: 'nightly-cleanup',
          status: 'success',
          startedAt: '2026-01-01T00:00:00.000Z',
          finishedAt: '2026-01-01T00:00:05.000Z',
          details: { removed: 3 },
          errorMessage: null,
        },
      }),
    } as never);

    getUsersMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        items: [
          {
            id: 'u1',
            name: 'Jane Doe',
            email: 'jane@example.com',
            emailVerified: true,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
      }),
    } as never);

    getCronRunsMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        items: [
          {
            id: 'run-1',
            jobName: 'nightly-cleanup',
            status: 'success',
            startedAt: '2026-01-01T00:00:00.000Z',
            finishedAt: '2026-01-01T00:00:05.000Z',
            details: { removed: 3 },
            errorMessage: null,
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
      }),
    } as never);

    renderWithQueryClient(<Dashboard />);

    expect(await screen.findByText('42')).toBeInTheDocument();
    expect(screen.getByText('128')).toBeInTheDocument();
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByText('jane@example.com')).toBeInTheDocument();
    expect(screen.getByText('Yes')).toBeInTheDocument();
    expect(screen.getAllByText('nightly-cleanup')).toHaveLength(2);
    expect(screen.getByText('{"removed":3}')).toBeInTheDocument();
  });

  it('renders empty states when no users or cron runs exist', async () => {
    getStatsMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        totalWebUsers: 0,
        totalNotes: 0,
        latestCronRun: null,
      }),
    } as never);
    getUsersMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 }),
    } as never);
    getCronRunsMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 }),
    } as never);

    renderWithQueryClient(<Dashboard />);

    expect(await screen.findByText('No runs yet')).toBeInTheDocument();
    expect(await screen.findByText('No web users registered yet.')).toBeInTheDocument();
    expect(await screen.findByText('No cron runs recorded yet.')).toBeInTheDocument();
  });

  it('renders an error alert when an admin endpoint fails', async () => {
    getStatsMock.mockResolvedValue({ ok: false } as never);
    getUsersMock.mockResolvedValue({ ok: false } as never);
    getCronRunsMock.mockResolvedValue({ ok: false } as never);

    renderWithQueryClient(<Dashboard />);

    expect(
      await screen.findByText(
        'One or more admin endpoints failed to load. Confirm your admin session is active.',
      ),
    ).toBeInTheDocument();
  });
});
