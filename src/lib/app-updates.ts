// Over-the-air updates (EAS Update, free plan). The location service keeps the app alive for
// days, so checking only at launch would rarely run: also check when it returns to the
// foreground, at most every few hours.
import * as Updates from 'expo-updates';
import { useEffect } from 'react';
import { AppState } from 'react-native';

export const CHECK_EVERY_MS = 3 * 60 * 60 * 1000;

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

/** Mounted once in the signed-in layout. Silent: failures (offline) just wait for next time. */
export function useBackgroundUpdateCheck() {
  useEffect(() => {
    if (!Updates.isEnabled) return;
    let last: number | null = Date.now(); // the launch itself already checked (ON_LOAD)
    const sub = AppState.addEventListener('change', (state) => {
      const now = Date.now();
      if (state !== 'active' || !shouldCheck(last, now)) return;
      last = now;
      downloadUpdate().catch(() => undefined);
    });
    return () => sub.remove();
  }, []);
}
