import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';

import { connectNetwork, retryDelay, shouldRetry } from './network';

// React Native has no window focus: treat "app back in the foreground" as focus,
// so queries with refetchOnWindowFocus (e.g. permissions) re-run when the person returns.
focusManager.setEventListener((setFocused) => {
  const sub = AppState.addEventListener('change', (state) => setFocused(state === 'active'));
  return () => sub.remove();
});

connectNetwork();

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: shouldRetry, retryDelay, staleTime: 30_000 },
    // Writes are retried only for transient failures; the screens show the error otherwise.
    mutations: { retry: shouldRetry, retryDelay },
  },
});

export const queryKeys = {
  profile: (userId: string) => ['profile', userId] as const,
  circles: ['circles'] as const,
  circle: (id: string) => ['circle', id] as const,
  members: (circleId: string) => ['members', circleId] as const,
  permissions: ['permissions'] as const,
  locationServices: ['location-services'] as const,
};
