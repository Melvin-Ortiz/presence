import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';

// React Native has no window focus: treat "app back in the foreground" as focus,
// so queries with refetchOnWindowFocus (e.g. permissions) re-run when the person returns.
focusManager.setEventListener((setFocused) => {
  const sub = AppState.addEventListener('change', (state) => setFocused(state === 'active'));
  return () => sub.remove();
});

export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 2, staleTime: 30_000 } },
});

export const queryKeys = {
  profile: (userId: string) => ['profile', userId] as const,
  circles: ['circles'] as const,
  circle: (id: string) => ['circle', id] as const,
  members: (circleId: string) => ['members', circleId] as const,
  permissions: ['permissions'] as const,
  locationServices: ['location-services'] as const,
};
