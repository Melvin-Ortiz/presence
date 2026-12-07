import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { fetchProfile, updateProfile } from '@/features/profile/api';
import { queryKeys } from '@/lib/query';

import { profileStatusChanged, toProfileStatus } from './status';
import { currentPlatform, readSnapshot } from './system';

/** Current permission snapshot; re-read every time the app returns to the foreground. */
export function usePermissions() {
  return useQuery({
    queryKey: queryKeys.permissions,
    queryFn: readSnapshot,
    staleTime: 0,
    refetchOnWindowFocus: 'always',
    retry: false,
  });
}

/** Saves the snapshot to profiles.permission_status when it changes (docs/03, "Comprobación continua"). */
export function useSyncPermissionStatus(userId: string) {
  const { data: snapshot } = usePermissions();
  useEffect(() => {
    if (!snapshot) return;
    let cancelled = false;
    (async () => {
      const next = toProfileStatus(currentPlatform, snapshot);
      const profile = await fetchProfile(userId);
      if (cancelled || !profileStatusChanged(profile.permission_status, next)) return;
      await updateProfile(userId, { permission_status: next });
    })().catch(() => {
      // Offline or transient error: the next foreground check retries.
    });
    return () => {
      cancelled = true;
    };
  }, [snapshot, userId]);
}
