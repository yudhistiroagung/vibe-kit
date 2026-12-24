import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminAuthClient } from '../../lib/auth-client';
import { renderWithQueryClient } from '../../test/test-utils';
import { Login } from './Login';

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

describe('Login', () => {
  const signInEmailMock = vi.mocked(adminAuthClient.signIn.email);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows validation errors when submitted with empty fields', async () => {
    const user = userEvent.setup();
    renderWithQueryClient(<Login />);

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(signInEmailMock).not.toHaveBeenCalled();
  });

  it('submits credentials and navigates to / on success', async () => {
    const user = userEvent.setup();
    signInEmailMock.mockResolvedValue({ data: { user: { id: 'admin-1' } }, error: null } as never);

    renderWithQueryClient(<Login />);

    await user.type(screen.getByLabelText(/admin email/i), 'admin@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith({ to: '/' });
    });

    expect(signInEmailMock).toHaveBeenCalledWith({
      email: 'admin@example.com',
      password: 'password123',
    });
  });

  it('renders server error alert when sign in fails', async () => {
    const user = userEvent.setup();
    signInEmailMock.mockResolvedValue({
      data: null,
      error: { message: 'Invalid admin credentials.' },
    } as never);

    renderWithQueryClient(<Login />);

    await user.type(screen.getByLabelText(/admin email/i), 'admin@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Invalid admin credentials.')).toBeInTheDocument();
    expect(navigateMock).not.toHaveBeenCalled();
  });
});
