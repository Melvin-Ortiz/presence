// Keeps background sharing in step with the session, the pause and the app state.
import { useEffect } from 'react';
import { onlineManager } from '@tanstack/react-query';
import { AppState } from 'react-native';

import { fetchProfile, updateProfile } from '@/features/profile/api';

import { pauseUntil, type PauseOption } from './pause';
import { clearQueue } from './queue';
import { ensureSharing, refreshSharingOptions, stopSharing } from './service';
import { reportCurrentPosition } from './services';
import { cancelStaleAlarm } from './stale-alarm';
import { cachePause, retryQueue } from './upload';

async function syncOnce(userId: string) {
  try {
    const profile = await fetchProfile(userId);
    cachePause(profile.sharing_paused_until);
  } catch {
    // Offline: keep the cached pause value.
  }
  await ensureSharing().catch(() => false);
  // Battery may have crossed the auto-saver limit since last time.
  await refreshSharingOptions().catch(() => undefined);
  await retryQueue().catch(() => undefined);
  // Appear on the map right away instead of after the next background batch.
  await reportCurrentPosition();
}

/**
 * Mounted once in the signed-in layout: starts sharing and retries the offline queue when
 * the app returns to the foreground and as soon as the connection comes back.
 */
export function useSharingLifecycle(userId: string) {
  useEffect(() => {
    void syncOnce(userId);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncOnce(userId);
    });
    let wasOnline = onlineManager.isOnline();
    const unsubscribe = onlineManager.subscribe((online) => {
      if (online && !wasOnline && AppState.currentState === 'active') void syncOnce(userId);
      wasOnline = online;
    });
    return () => {
      sub.remove();
      unsubscribe();
    };
  }, [userId]);
}

export async function pauseSharing(userId: string, option: PauseOption): Promise<string> {
  const until = pauseUntil(option);
  await updateProfile(userId, { sharing_paused_until: until });
  cachePause(until);
  return until;
}

export async function resumeSharing(userId: string): Promise<void> {
  await updateProfile(userId, { sharing_paused_until: null });
  cachePause(null);
  await ensureSharing().catch(() => false);
  await reportCurrentPosition();
}

/** Sign-out and account deletion: stop the task and forget queued points and the pause. */
export async function stopSharingAndForget(): Promise<void> {
  await stopSharing().catch(() => undefined);
  await cancelStaleAlarm();
  clearQueue(localStorage);
  cachePause(null);
}
