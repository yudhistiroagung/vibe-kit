import { webAuthClient } from '../../lib/auth-client';

export function useSession() {
  return webAuthClient.useSession();
}
