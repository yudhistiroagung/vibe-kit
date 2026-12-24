import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../lib/api-client';
import { createQueryWrapper } from '../../test/test-utils';
import { useDashboard } from './Dashboard.hook';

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

describe('useDashboard', () => {
  const getStatsMock = vi.mocked(apiClient.api.admin.stats.$get);
  const getUsersMock = vi.mocked(apiClient.api.admin.users.$get);
  const getCronRunsMock = vi.mocked(apiClient.api.admin['cron-runs'].$get);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('aggregates stats, users, and cron runs from admin endpoints', async () => {
    const statsPayload = {
      totalWebUsers: 5,
      totalNotes: 18,
      latestCronRun: {
        id: 'run-1',
        jobName: 'daily-summary',
        status: 'success',
        startedAt: '2026-01-01T00:00:00.000Z',
        finishedAt: '2026-01-01T00:00:02.000Z',
        details: { ok: true },
        errorMessage: null,
      },
    };
    const usersPayload = {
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
    };
    const cronRunsPayload = {
      items: [statsPayload.latestCronRun],
      total: 1,
      page: 1,
      limit: 20,
    };

    getStatsMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue(statsPayload),
    } as never);
    getUsersMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue(usersPayload),
    } as never);
    getCronRunsMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue(cronRunsPayload),
    } as never);

    const { result } = renderHook(() => useDashboard(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.stats).toEqual(statsPayload);
      expect(result.current.users).toEqual(usersPayload.items);
      expect(result.current.cronRuns).toEqual(cronRunsPayload.items);
    });

    expect(result.current.hasError).toBe(false);
    expect(result.current.isLoadingUsers).toBe(false);
    expect(result.current.isLoadingCronRuns).toBe(false);
  });

  it('sets hasError when any admin endpoint fails', async () => {
    getStatsMock.mockResolvedValue({ ok: false } as never);
    getUsersMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 }),
    } as never);
    getCronRunsMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 }),
    } as never);

    const { result } = renderHook(() => useDashboard(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.hasError).toBe(true);
    });
  });
});
