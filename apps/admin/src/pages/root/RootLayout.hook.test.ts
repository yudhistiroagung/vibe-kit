import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminAuthClient } from '../../lib/auth-client';
import { createQueryWrapper } from '../../test/test-utils';
import { useRootLayout } from './RootLayout.hook';

const navigateMock = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigateMock,
}));

vi.mock('../../lib/auth-client', () => ({
  adminAuthClient: {
    getSession: vi.fn(),
    signOut: vi.fn(),
  },
}));

describe('useRootLayout', () => {
  const getSessionMock = vi.mocked(adminAuthClient.getSession);
  const signOutMock = vi.mocked(adminAuthClient.signOut);

  beforeEach(() => {
    vi.clearAllMocks();
    getSessionMock.mockResolvedValue({
      data: { user: { id: 'admin-1', email: 'admin@example.com' } },
      error: null,
    } as never);
  });

  it('exposes session data from useSession', async () => {
    const { result } = renderHook(() => useRootLayout(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.session).toEqual({
        user: { id: 'admin-1', email: 'admin@example.com' },
      });
    });
    expect(result.current.isSigningOut).toBe(false);
  });

  it('signs out, clears cached session, and navigates to /login on success', async () => {
    signOutMock.mockResolvedValue({ data: { success: true }, error: null } as never);

    const { result } = renderHook(() => useRootLayout(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.session).not.toBeUndefined();
    });

    act(() => {
      result.current.handleSignOut();
    });

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith({ to: '/login' });
    });

    expect(signOutMock).toHaveBeenCalledTimes(1);
    expect(result.current.session).toBeNull();
  });

  it('does not navigate when sign out fails', async () => {
    signOutMock.mockResolvedValue({
      data: null,
      error: { message: 'Sign out failed' },
    } as never);

    const { result } = renderHook(() => useRootLayout(), {
      wrapper: createQueryWrapper(),
    });

    act(() => {
      result.current.handleSignOut();
    });

    await waitFor(() => {
      expect(signOutMock).toHaveBeenCalledTimes(1);
    });

    expect(navigateMock).not.toHaveBeenCalled();
  });
});
