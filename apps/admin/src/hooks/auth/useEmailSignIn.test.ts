import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminAuthClient } from '../../lib/auth-client';
import { createQueryWrapper } from '../../test/test-utils';
import { useEmailSignIn } from './useEmailSignIn';

vi.mock('../../lib/auth-client', () => ({
  adminAuthClient: {
    signIn: {
      email: vi.fn(),
    },
  },
}));

describe('useEmailSignIn', () => {
  const signInEmailMock = vi.mocked(adminAuthClient.signIn.email);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns response data when admin sign in succeeds', async () => {
    const payload = { user: { id: 'admin-1', email: 'admin@example.com' } };
    signInEmailMock.mockResolvedValue({ data: payload, error: null } as never);

    const { result } = renderHook(() => useEmailSignIn(), {
      wrapper: createQueryWrapper(),
    });

    act(() => {
      result.current.mutate({
        email: 'admin@example.com',
        password: 'password123',
      });
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(signInEmailMock).toHaveBeenCalledWith({
      email: 'admin@example.com',
      password: 'password123',
    });
    expect(result.current.data).toEqual(payload);
    expect(result.current.error).toBeNull();
  });

  it('throws and exposes error when admin auth client returns an error', async () => {
    signInEmailMock.mockResolvedValue({
      data: null,
      error: { message: 'Invalid admin credentials.' },
    } as never);

    const { result } = renderHook(() => useEmailSignIn(), {
      wrapper: createQueryWrapper(),
    });

    act(() => {
      result.current.mutate({
        email: 'admin@example.com',
        password: 'wrong-password',
      });
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toBe('Invalid admin credentials.');
  });
});
