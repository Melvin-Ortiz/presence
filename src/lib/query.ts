import { focusManager, MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';

import { errorKind } from './errors';
import { connectNetwork, retryDelay, shouldRetry } from './network';
import { captureError } from './telemetry';

// React Native has no window focus: treat "app back in the foreground" as focus,
// so queries with refetchOnWindowFocus (e.g. permissions) re-run when the person returns.
focusManager.setEventListener((setFocused) => {
  const sub = AppState.addEventListener('change', (state) => setFocused(state === 'active'));
  return () => sub.remove();
});

connectNetwork();

// Unexpected failures only: offline, session, permission and server errors are expected and
// already handled by the screens (and would drown the real bugs).
function reportUnexpected(error: unknown) {
  if (errorKind(error) === 'generic' && error instanceof Error && !('code' in error)) {
    captureError(error, { source: 'query' });
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: reportUnexpected }),
  mutationCache: new MutationCache({ onError: reportUnexpected }),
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
