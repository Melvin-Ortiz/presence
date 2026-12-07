import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 2, staleTime: 30_000 } },
});

export const queryKeys = {
  profile: (userId: string) => ['profile', userId] as const,
  circles: ['circles'] as const,
  circle: (id: string) => ['circle', id] as const,
  members: (circleId: string) => ['members', circleId] as const,
};
