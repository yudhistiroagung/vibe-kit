import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../lib/api-client';
import { createQueryWrapper } from '../../test/test-utils';
import { useGetAdminUsers } from './useGetAdminUsers';

vi.mock('../../lib/api-client', () => ({
  apiClient: {
    api: {
      admin: {
        users: {
          $get: vi.fn(),
        },
      },
    },
  },
}));

describe('useGetAdminUsers', () => {
  const getUsersMock = vi.mocked(apiClient.api.admin.users.$get);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches paginated web users with default page and limit', async () => {
    const payload = {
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
    getUsersMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue(payload),
    } as never);

    const { result } = renderHook(() => useGetAdminUsers(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(getUsersMock).toHaveBeenCalledWith({ query: { page: '1', limit: '20' } });
    expect(result.current.data).toEqual(payload);
  });

  it('throws when the users endpoint fails', async () => {
    getUsersMock.mockResolvedValue({ ok: false } as never);

    const { result } = renderHook(() => useGetAdminUsers({ page: 2, limit: 10 }), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(getUsersMock).toHaveBeenCalledWith({ query: { page: '2', limit: '10' } });
    expect(result.current.error?.message).toBe('Failed to load users');
  });
});
