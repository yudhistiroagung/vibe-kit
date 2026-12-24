import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminAuthClient } from '../../lib/auth-client';
import { renderWithQueryClient } from '../../test/test-utils';
import { RootLayout } from './RootLayout';

const navigateMock = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  Outlet: () => <div data-testid="outlet">Admin content</div>,
  useNavigate: () => navigateMock,
}));

vi.mock('../../lib/auth-client', () => ({
  adminAuthClient: {
    useSession: vi.fn(),
    signOut: vi.fn(),
  },
}));

describe('RootLayout', () => {
  const useSessionMock = vi.mocked(adminAuthClient.useSession);
  const signOutMock = vi.mocked(adminAuthClient.signOut);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders admin header badge and hides sign out when unauthenticated', () => {
    useSessionMock.mockReturnValue({ data: null } as never);

    renderWithQueryClient(<RootLayout />);

    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /sign out/i })).not.toBeInTheDocument();
    expect(screen.getByTestId('outlet')).toHaveTextContent('Admin content');
  });

  it('renders admin email and signs out when authenticated', async () => {
    const user = userEvent.setup();
    useSessionMock.mockReturnValue({
      data: { user: { id: 'admin-1', email: 'admin@example.com' } },
    } as never);
    signOutMock.mockResolvedValue({ data: { success: true }, error: null } as never);

    renderWithQueryClient(<RootLayout />);

    expect(screen.getByText('admin@example.com')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /sign out/i }));

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith({ to: '/login' });
    });

    expect(signOutMock).toHaveBeenCalledTimes(1);
  });
});
