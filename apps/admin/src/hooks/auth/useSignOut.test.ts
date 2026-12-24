import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminAuthClient } from '../../lib/auth-client';
import { createQueryWrapper, createTestQueryClient } from '../../test/test-utils';
import { authQueryKeys } from './queryKeys';
import { useSignOut } from './useSignOut';

vi.mock('../../lib/auth-client', () => ({
  adminAuthClient: {
    signOut: vi.fn(),
  },
}));

describe('useSignOut', () => {
  const signOutMock = vi.mocked(adminAuthClient.signOut);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('clears cached session and domain queries on sign out', async () => {
    signOutMock.mockResolvedValue({ data: { success: true }, error: null } as never);

    const queryClient = createTestQueryClient();
    queryClient.setQueryData(authQueryKeys.session, { user: { id: 'admin-1' } });
    queryClient.setQueryData(['admin', 'stats'], { totalUsers: 5 });

    const { result } = renderHook(() => useSignOut(), {
      wrapper: createQueryWrapper(queryClient),
    });

    act(() => {
      result.current.mutate();
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(queryClient.getQueryData(authQueryKeys.session)).toBeNull();
    expect(queryClient.getQueryData(['admin', 'stats'])).toBeUndefined();
  });
});
