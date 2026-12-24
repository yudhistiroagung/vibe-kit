import { useQuery } from '@tanstack/react-query';
import { sessionQueryOptions } from './sessionQueryOptions';

export function useSession() {
  return useQuery(sessionQueryOptions);
}
