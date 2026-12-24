import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { webAuthClient } from '../../lib/auth-client';
import { renderWithQueryClient } from '../../test/test-utils';
import { RootLayout } from './RootLayout';

const navigateMock = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  Outlet: () => <div data-testid="outlet">Page content</div>,
  useNavigate: () => navigateMock,
}));

vi.mock('../../lib/auth-client', () => ({
  webAuthClient: {
    getSession: vi.fn(),
    signOut: vi.fn(),
  },
}));

describe('RootLayout', () => {
  const getSessionMock = vi.mocked(webAuthClient.getSession);
  const signOutMock = vi.mocked(webAuthClient.signOut);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders sign in and sign up links when unauthenticated', async () => {
    getSessionMock.mockResolvedValue({ data: null, error: null } as never);

    renderWithQueryClient(<RootLayout />);

    expect(await screen.findByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: /sign up/i })).toHaveAttribute('href', '/register');
    expect(screen.getByTestId('outlet')).toHaveTextContent('Page content');
  });

  it('renders user email and signs out when authenticated', async () => {
    const user = userEvent.setup();
    getSessionMock.mockResolvedValue({
      data: { user: { id: 'u1', email: 'jane@example.com' } },
      error: null,
    } as never);
    signOutMock.mockResolvedValue({ data: { success: true }, error: null } as never);

    renderWithQueryClient(<RootLayout />);

    expect(await screen.findByText('jane@example.com')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /sign out/i }));

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith({ to: '/login' });
    });

    expect(signOutMock).toHaveBeenCalledTimes(1);
  });
});
