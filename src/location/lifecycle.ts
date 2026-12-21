// Keeps background sharing in step with the session, the pause and the app state.
import { useEffect } from 'react';
import { onlineManager } from '@tanstack/react-query';
import { AppState } from 'react-native';

import { flushAlerts, forgetAlerts } from '@/features/alerts/outbox';
import { flushOutbox, forgetOutbox } from '@/features/chat/outbox';
import { stopPlaces, syncPlaces } from '@/features/places/api';
import { forgetSafety } from '@/features/safety/api';
import { forgetTrip } from '@/features/trips/api';
import { fetchProfile, updateProfile } from '@/features/profile/api';

import { startForegroundWatch, stopForegroundWatch } from './foreground';
import { pauseUntil, type PauseOption } from './pause';
import { cancelPauseReminder, schedulePauseReminder } from './pause-reminder';
import { clearQueue } from './queue';
import { ensureSharing, refreshSharingOptions, stopSharing } from './service';
import { reportCurrentPosition } from './services';
import { cancelStaleAlarm } from './stale-alarm';
import { cachePause, forgetUploadState, retryQueue } from './upload';

// A pause or resume chosen offline: applied locally at once (the task reads the cached value)
// and sent to the server as soon as there is a connection.
const PENDING_KEY = 'presence.pause_pending.v1';

async function flushPendingPause(userId: string): Promise<void> {
  const raw = localStorage.getItem(PENDING_KEY);
  if (raw == null) return;
  const { until } = JSON.parse(raw) as { until: string | null };
  await updateProfile(userId, { sharing_paused_until: until });
  localStorage.removeItem(PENDING_KEY);
}

async function syncOnce(userId: string) {
  await flushPendingPause(userId).catch(() => undefined);
  try {
    const profile = await fetchProfile(userId);
    cachePause(profile.sharing_paused_until);
  } catch {
    // Offline: keep the cached pause value.
  }
  await ensureSharing().catch(() => false);
  // Places with arrival notices (D35): keep the phone's watch in step with the saved list.
  await syncPlaces().catch(() => undefined);
  // Battery may have crossed the auto-saver limit since last time.
  await refreshSharingOptions().catch(() => undefined);
  await retryQueue().catch(() => undefined);
  // SOS, "Llegué", places and battery saved without signal (D35).
  await flushAlerts().catch(() => undefined);
  // Chat messages written without connection.
  await flushOutbox().catch(() => undefined);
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
    // App open: every fix goes out at once (foreground.ts). Closed: the background task alone.
    if (AppState.currentState === 'active') startForegroundWatch();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        startForegroundWatch();
        void syncOnce(userId);
      } else if (state === 'background') stopForegroundWatch();
    });
    let wasOnline = onlineManager.isOnline();
    const unsubscribe = onlineManager.subscribe((online) => {
      if (online && !wasOnline && AppState.currentState === 'active') void syncOnce(userId);
      wasOnline = online;
    });
    return () => {
      sub.remove();
      unsubscribe();
      stopForegroundWatch();
    };
  }, [userId]);
}

export type PauseResult = { until: string | null; queued: boolean };

async function setPause(userId: string, until: string | null): Promise<PauseResult> {
  if (!onlineManager.isOnline()) {
    localStorage.setItem(PENDING_KEY, JSON.stringify({ until }));
    cachePause(until);
    return { until, queued: true };
  }
  await updateProfile(userId, { sharing_paused_until: until });
  localStorage.removeItem(PENDING_KEY);
  cachePause(until);
  return { until, queued: false };
}

/** Pauses with a preset (1 h, 8 h…) or until an exact time (custom pause). */
export async function pauseSharing(
  userId: string,
  choice: PauseOption | { until: Date },
): Promise<PauseResult> {
  const until = typeof choice === 'string' ? pauseUntil(choice) : choice.until.toISOString();
  const result = await setPause(userId, until);
  await schedulePauseReminder(until);
  return result;
}

export async function resumeSharing(userId: string): Promise<PauseResult> {
  const result = await setPause(userId, null);
  await cancelPauseReminder();
  await ensureSharing().catch(() => false);
  if (!result.queued) await reportCurrentPosition();
  return result;
}

/** Sign-out and account deletion: stop the task and forget queued points and the pause. */
export async function stopSharingAndForget(): Promise<void> {
  stopForegroundWatch();
  await stopSharing().catch(() => undefined);
  await stopPlaces().catch(() => undefined);
  forgetAlerts();
  forgetOutbox();
  forgetSafety();
  forgetTrip();
  await cancelStaleAlarm();
  await cancelPauseReminder();
  localStorage.removeItem(PENDING_KEY);
  clearQueue(localStorage);
  forgetUploadState();
  cachePause(null);
}
