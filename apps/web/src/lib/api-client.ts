import type { AppType } from '@vibe-kit/api/rpc';
import { hc } from 'hono/client';

const apiBaseUrl = import.meta.env.VITE_API_URL || window.location.origin;

export const apiClient = hc<AppType>(apiBaseUrl, {
  init: {
    credentials: 'include',
  },
});
