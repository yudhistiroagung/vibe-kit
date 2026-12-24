import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { webAuthClient } from '../../lib/auth-client';
import { createQueryWrapper, createTestQueryClient } from '../../test/test-utils';
import { sessionQueryOptions } from './sessionQueryOptions';
import { useSession } from './useSession';

vi.mock('../../lib/auth-client', () => ({
  webAuthClient: {
    getSession: vi.fn(),
  },
}));

describe('useSession', () => {
  const getSessionMock = vi.mocked(webAuthClient.getSession);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads and caches session via TanStack Query so subsequent query calls skip network', async () => {
    const payload = {
      session: { id: 'sess-1', userId: 'u1' },
      user: { id: 'u1', email: 'jane@example.com' },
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
