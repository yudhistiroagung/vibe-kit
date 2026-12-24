import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { webAuthClient } from '../../lib/auth-client';
import { renderWithQueryClient } from '../../test/test-utils';
import { Register } from './Register';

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
    signUp: {
      email: vi.fn(),
    },
  },
}));

describe('Register', () => {
  const signUpEmailMock = vi.mocked(webAuthClient.signUp.email);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows validation errors when submitted with empty fields', async () => {
    const user = userEvent.setup();
    renderWithQueryClient(<Register />);

    await user.click(screen.getByRole('button', { name: /sign up/i }));

    expect(await screen.findByText('Name must be at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(signUpEmailMock).not.toHaveBeenCalled();
  });

  it('submits the form and navigates to /notes on success', async () => {
    const user = userEvent.setup();
    signUpEmailMock.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null } as never);

    renderWithQueryClient(<Register />);

    await user.type(screen.getByLabelText(/name/i), 'Jane Doe');
    await user.type(screen.getByLabelText(/email/i), 'jane@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign up/i }));

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith({ to: '/notes' });
    });

    expect(signUpEmailMock).toHaveBeenCalledWith({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'password123',
    });
  });

  it('renders server error alert when registration fails', async () => {
    const user = userEvent.setup();
    signUpEmailMock.mockResolvedValue({
      data: null,
      error: { message: 'User already exists' },
    } as never);

    renderWithQueryClient(<Register />);

    await user.type(screen.getByLabelText(/name/i), 'Jane Doe');
    await user.type(screen.getByLabelText(/email/i), 'jane@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign up/i }));

    expect(await screen.findByText('User already exists')).toBeInTheDocument();
    expect(navigateMock).not.toHaveBeenCalled();
  });
});
