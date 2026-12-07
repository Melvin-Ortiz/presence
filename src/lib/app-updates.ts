// Over-the-air updates (EAS Update, free plan). The location service keeps the app alive for
// days, so checking only at launch would rarely run: also check when it returns to the
// foreground and every half hour while open (useAutoUpdates).
import * as Updates from 'expo-updates';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

export const CHECK_EVERY_MS = 30 * 60 * 1000;

export function shouldCheck(lastCheck: number | null, now: number, every = CHECK_EVERY_MS) {
  return lastCheck === null || now - lastCheck >= every;
}

/** "2.0.0 · actualización del 8 dic", or "2.0.0 · versión instalada". */
export function describeRunning(
  version: string,
  createdAt: Date | null,
  embedded: boolean,
): string {
  if (embedded || !createdAt) return `${version} · versión instalada`;
  const day = createdAt.toLocaleDateString('es', { day: 'numeric', month: 'short' });
  return `${version} · actualización del ${day}`;
}

/** Downloads a waiting update; returns true when one is ready to apply. */
export async function downloadUpdate(): Promise<boolean> {
  if (!Updates.isEnabled) return false;
  const check = await Updates.checkForUpdateAsync();
  if (!check.isAvailable) return false;
  const fetched = await Updates.fetchUpdateAsync();
  return fetched.isNew;
}

/** Away at least this long before a postponed update applies itself on return. */
export const APPLY_AFTER_AWAY_MS = 2 * 60 * 1000;

/** A postponed, downloaded update applies on return only after a real absence (not a photo picker). */
export function shouldApplyOnReturn(pending: boolean, awayMs: number, min = APPLY_AFTER_AWAY_MS) {
  return pending && awayMs >= min;
}

/**
 * Mounted once in the signed-in layout. Looks for updates by itself: at launch (ON_LOAD), every
 * 30 minutes while the app is open and whenever it returns to the foreground. A downloaded
 * update is offered in UpdateSheet; if postponed it applies when the person comes back after
 * a while. Failures (offline) just wait for the next check.
 */
export function useAutoUpdates() {
  const { isUpdatePending } = Updates.useUpdates();
  const pending = useRef(isUpdatePending);
  useEffect(() => {
    pending.current = isUpdatePending;
  }, [isUpdatePending]);

  useEffect(() => {
    if (!Updates.isEnabled) return;
    let last: number | null = Date.now(); // the launch itself already checked (ON_LOAD)
    let leftAt: number | null = null;
    const check = () => {
      const now = Date.now();
      if (pending.current || !shouldCheck(last, now)) return;
      last = now;
      downloadUpdate().catch(() => undefined);
    };
    const timer = setInterval(
      () => {
        if (AppState.currentState === 'active') check();
      },
      5 * 60 * 1000,
    );
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        leftAt ??= Date.now();
        return;
      }
      const away = leftAt == null ? 0 : Date.now() - leftAt;
      leftAt = null;
      if (shouldApplyOnReturn(pending.current, away)) {
        void Updates.reloadAsync().catch(() => undefined);
        return;
      }
      check();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
}
