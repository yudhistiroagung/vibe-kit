import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { webAuthClient } from '../../lib/auth-client';
import { createQueryWrapper } from '../../test/test-utils';
import { useRootLayout } from './RootLayout.hook';

const navigateMock = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigateMock,
}));

vi.mock('../../lib/auth-client', () => ({
  webAuthClient: {
    useSession: vi.fn(),
    signOut: vi.fn(),
  },
}));

describe('useRootLayout', () => {
  const useSessionMock = vi.mocked(webAuthClient.useSession);
  const signOutMock = vi.mocked(webAuthClient.signOut);

  beforeEach(() => {
    vi.clearAllMocks();
    useSessionMock.mockReturnValue({
      data: { user: { id: 'u1', email: 'jane@example.com' } },
    } as never);
  });

  it('exposes session data from useSession', () => {
    const { result } = renderHook(() => useRootLayout(), {
      wrapper: createQueryWrapper(),
    });

    expect(result.current.session).toEqual({
      user: { id: 'u1', email: 'jane@example.com' },
    });
    expect(result.current.isSigningOut).toBe(false);
  });

  it('signs out and navigates to /login on success', async () => {
    signOutMock.mockResolvedValue({ data: { success: true }, error: null } as never);

    const { result } = renderHook(() => useRootLayout(), {
      wrapper: createQueryWrapper(),
    });

    act(() => {
      result.current.handleSignOut();
    });

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith({ to: '/login' });
    });

    expect(signOutMock).toHaveBeenCalledTimes(1);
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
