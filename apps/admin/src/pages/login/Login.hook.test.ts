import { act, renderHook, waitFor } from '@testing-library/react';
import { useController } from 'react-hook-form';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminAuthClient } from '../../lib/auth-client';
import { createQueryWrapper } from '../../test/test-utils';
import { useLogin } from './Login.hook';

const navigateMock = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigateMock,
}));

vi.mock('../../lib/auth-client', () => ({
  adminAuthClient: {
    signIn: {
      email: vi.fn(),
    },
  },
}));

function useLoginHarness() {
  const presenter = useLogin();
  const email = useController({ control: presenter.control, name: 'email' });
  const password = useController({ control: presenter.control, name: 'password' });
  return { presenter, email, password };
}

describe('useLogin', () => {
  const signInEmailMock = vi.mocked(adminAuthClient.signIn.email);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('submits valid credentials and navigates to / on success', async () => {
    signInEmailMock.mockResolvedValue({ data: { user: { id: 'admin-1' } }, error: null } as never);

    const { result } = renderHook(() => useLoginHarness(), {
      wrapper: createQueryWrapper(),
    });

    act(() => {
      result.current.email.field.onChange('admin@example.com');
      result.current.password.field.onChange('password123');
    });

    await act(async () => {
      await result.current.presenter.handleSubmit();
    });

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith({ to: '/' });
    });

    expect(signInEmailMock).toHaveBeenCalledWith({
      email: 'admin@example.com',
      password: 'password123',
    });
    expect(result.current.presenter.serverError).toBeNull();
  });

  it('exposes serverError and does not navigate when sign in fails', async () => {
    signInEmailMock.mockResolvedValue({
      data: null,
      error: { message: 'Invalid admin credentials.' },
    } as never);

    const { result } = renderHook(() => useLoginHarness(), {
      wrapper: createQueryWrapper(),
    });

    act(() => {
      result.current.email.field.onChange('admin@example.com');
      result.current.password.field.onChange('wrongpassword');
    });

    await act(async () => {
      await result.current.presenter.handleSubmit();
    });

    await waitFor(() => {
      expect(result.current.presenter.serverError).toBe('Invalid admin credentials.');
    });

    expect(navigateMock).not.toHaveBeenCalled();
  });
});
