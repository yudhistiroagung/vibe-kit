import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { webAuthClient } from '../../lib/auth-client';
import { renderWithQueryClient } from '../../test/test-utils';
import { Login } from './Login';

const navigateMock = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => navigateMock,
}));

vi.mock('../../lib/auth-client', () => ({
  webAuthClient: {
    signIn: {
      email: vi.fn(),
    },
  },
}));

describe('Login', () => {
  const signInEmailMock = vi.mocked(webAuthClient.signIn.email);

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

  it('submits credentials and navigates to /notes on success', async () => {
    const user = userEvent.setup();
    signInEmailMock.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null } as never);

    renderWithQueryClient(<Login />);

    await user.type(screen.getByLabelText(/email/i), 'jane@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith({ to: '/notes' });
    });

    expect(signInEmailMock).toHaveBeenCalledWith({
      email: 'jane@example.com',
      password: 'password123',
    });
  });

  it('renders server error alert when sign in fails', async () => {
    const user = userEvent.setup();
    signInEmailMock.mockResolvedValue({
      data: null,
      error: { message: 'Invalid email or password' },
    } as never);

    renderWithQueryClient(<Login />);

    await user.type(screen.getByLabelText(/email/i), 'jane@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('links to the register page', () => {
    renderWithQueryClient(<Login />);

    const link = screen.getByRole('link', { name: /create one/i });
    expect(link).toHaveAttribute('href', '/register');
  });
});
