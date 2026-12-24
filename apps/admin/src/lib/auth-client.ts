import { createAuthClient } from 'better-auth/react';

const baseURL = import.meta.env.VITE_API_URL || window.location.origin;

export const adminAuthClient = createAuthClient({
  baseURL,
  basePath: '/api/admin/auth',
  fetchOptions: {
    credentials: 'include',
  },
});
