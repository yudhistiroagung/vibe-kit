import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../lib/api-client';
import { createQueryWrapper } from '../../test/test-utils';
import { useGetCronRuns } from './useGetCronRuns';

vi.mock('../../lib/api-client', () => ({
  apiClient: {
    api: {
      admin: {
        'cron-runs': {
          $get: vi.fn(),
        },
      },
    },
  },
}));

describe('useGetCronRuns', () => {
  const getCronRunsMock = vi.mocked(apiClient.api.admin['cron-runs'].$get);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches paginated cron runs with default page and limit', async () => {
    const payload = {
      items: [
        {
          id: 'run-1',
          jobName: 'cleanup',
          status: 'success',
          startedAt: '2026-01-01T00:00:00.000Z',
          finishedAt: '2026-01-01T00:00:03.000Z',
          details: { pruned: 5 },
          errorMessage: null,
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
    };
    getCronRunsMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue(payload),
    } as never);

    const { result } = renderHook(() => useGetCronRuns(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(getCronRunsMock).toHaveBeenCalledWith({ query: { page: '1', limit: '20' } });
    expect(result.current.data).toEqual(payload);
  });

  it('throws when the cron-runs endpoint fails', async () => {
    getCronRunsMock.mockResolvedValue({ ok: false } as never);

    const { result } = renderHook(() => useGetCronRuns({ page: 3, limit: 5 }), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(getCronRunsMock).toHaveBeenCalledWith({ query: { page: '3', limit: '5' } });
    expect(result.current.error?.message).toBe('Failed to load cron runs');
  });
});
