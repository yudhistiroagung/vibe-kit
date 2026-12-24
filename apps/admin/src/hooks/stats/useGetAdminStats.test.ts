import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../lib/api-client';
import { createQueryWrapper } from '../../test/test-utils';
import { useGetAdminStats } from './useGetAdminStats';

vi.mock('../../lib/api-client', () => ({
  apiClient: {
    api: {
      admin: {
        stats: {
          $get: vi.fn(),
        },
      },
    },
  },
}));

describe('useGetAdminStats', () => {
  const getStatsMock = vi.mocked(apiClient.api.admin.stats.$get);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns admin stats on success', async () => {
    const payload = {
      totalWebUsers: 12,
      totalNotes: 34,
      latestCronRun: {
        id: 'run-1',
        jobName: 'cleanup',
        status: 'success',
        startedAt: '2026-01-01T00:00:00.000Z',
        finishedAt: '2026-01-01T00:00:05.000Z',
        details: { cleaned: 2 },
        errorMessage: null,
      },
    };
    getStatsMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue(payload),
    } as never);

    const { result } = renderHook(() => useGetAdminStats(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(getStatsMock).toHaveBeenCalledTimes(1);
    expect(result.current.data).toEqual(payload);
  });

  it('throws when the stats endpoint returns a non-ok response', async () => {
    getStatsMock.mockResolvedValue({ ok: false } as never);

    const { result } = renderHook(() => useGetAdminStats(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toBe('Failed to load stats');
  });
});
