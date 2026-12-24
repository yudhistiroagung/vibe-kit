import type { AppType } from '@vibe-kit/api/rpc';
import { hc } from 'hono/client';

const apiBaseUrl = import.meta.env.VITE_API_URL || window.location.origin;

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

const fetchWithAuthHandling: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  if (response.status === 401) {
    unauthorizedHandler?.();
  }
  return response;
};

export const apiClient = hc<AppType>(apiBaseUrl, {
  fetch: fetchWithAuthHandling,
  init: {
    credentials: 'include',
  },
});
