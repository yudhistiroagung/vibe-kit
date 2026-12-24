import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminAuthClient } from '../../lib/auth-client';
import { createQueryWrapper, createTestQueryClient } from '../../test/test-utils';
import { sessionQueryOptions } from './sessionQueryOptions';
import { useSession } from './useSession';

vi.mock('../../lib/auth-client', () => ({
  adminAuthClient: {
    getSession: vi.fn(),
  },
}));

describe('useSession', () => {
  const getSessionMock = vi.mocked(adminAuthClient.getSession);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads and caches admin session via TanStack Query so subsequent query calls skip network', async () => {
    const payload = {
      session: { id: 'sess-1', userId: 'admin-1' },
      user: { id: 'admin-1', email: 'admin@example.com' },
    };
    getSessionMock.mockResolvedValue({ data: payload, error: null } as never);

    const queryClient = createTestQueryClient();
    const { result } = renderHook(() => useSession(), {
      wrapper: createQueryWrapper(queryClient),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual(payload);
    expect(getSessionMock).toHaveBeenCalledTimes(1);

    const cached = await queryClient.query(sessionQueryOptions);
    expect(cached).toEqual(payload);
    expect(getSessionMock).toHaveBeenCalledTimes(1);
  });

  it('throws when getSession returns an error', async () => {
    getSessionMock.mockResolvedValue({
      data: null,
      error: { message: 'Session service unavailable' },
    } as never);

    const { result } = renderHook(() => useSession(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toBe('Session service unavailable');
  });
});
