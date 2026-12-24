import { adminAuthClient } from '../../lib/auth-client';

export function useSession() {
  return adminAuthClient.useSession();
}
