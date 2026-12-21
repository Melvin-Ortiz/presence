// Over-the-air updates (EAS Update, free plan). The location service keeps the app alive for
// days, so checking only at launch would rarely run: also check when it returns to the
// foreground and every half hour while open (useAutoUpdates).
//
// Updates apply by themselves, with no sheet or banner: right away when one is ready within a
// few seconds of entering the app, otherwise the next time the person enters. Only a release
// marked `ask` in releases.json (policy changes, a big change the owner confirmed) is offered
// first. Every release still shows up in Ajustes › Acerca de › Historial de versiones.
import * as Updates from 'expo-updates';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { releaseFromManifest, type Release } from './changelog';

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

/**
 * An update that finishes downloading this soon after the person enters the app applies at
 * once (the app restarts behind the splash before they get going). Later, it waits for the next
 * time they enter, so it never restarts the app in the middle of something.
 */
export const ENTER_WINDOW_MS = 15_000;

/** Apply a quiet (not `ask`) update now, as the person enters the app? */
export function shouldApplyOnEnter(
  pending: boolean,
  ask: boolean,
  sinceEnterMs: number,
  window = ENTER_WINDOW_MS,
): boolean {
  return pending && !ask && sinceEnterMs >= 0 && sinceEnterMs <= window;
}

/** The downloaded update, if any, and whether it should be offered instead of applied. */
export function usePendingUpdate(): {
  pending: boolean;
  ask: boolean;
  notes: Release | null;
  id: string | null;
} {
  const { isUpdatePending, downloadedUpdate } = Updates.useUpdates();
  const notes = releaseFromManifest(downloadedUpdate?.manifest);
  return {
    pending: Updates.isEnabled && isUpdatePending,
    ask: notes?.ask === true,
    notes,
    id: downloadedUpdate?.updateId ?? null,
  };
}

// The update whose "Actualización lista" sheet the person closed ("Más tarde"). Only then do
// the small banners offer it, so the sheet and a banner never show at the same time.
let sheetDismissedId: string | null = null;
const sheetListeners = new Set<() => void>();

export function dismissUpdateSheet(id: string | null): void {
  sheetDismissedId = id;
  for (const l of sheetListeners) l();
}

export function useUpdateSheetDismissed(): string | null {
  return useSyncExternalStore(
    (l) => {
      sheetListeners.add(l);
      return () => void sheetListeners.delete(l);
    },
    () => sheetDismissedId,
  );
}

/** Away at least this long before a pending update applies itself on return. */
export const APPLY_AFTER_AWAY_MS = 2 * 60 * 1000;

/** A postponed, downloaded update applies on return only after a real absence (not a photo picker). */
export function shouldApplyOnReturn(pending: boolean, awayMs: number, min = APPLY_AFTER_AWAY_MS) {
  return pending && awayMs >= min;
}

// The launch counts as the first time the person enters the app.
const launchedAt = Date.now();

function sinceEntered(enteredAt: { current: number | null }): number {
  return Date.now() - (enteredAt.current ?? launchedAt);
}

/**
 * Mounted once in the signed-in layout. Looks for updates by itself: at launch (ON_LOAD), every
 * 30 minutes while the app is open and whenever it returns to the foreground. A downloaded
 * update applies by itself as the person enters the app (or the next time they do); only an
 * `ask` release is offered in UpdateSheet first. Failures (offline) wait for the next check.
 */
export function useAutoUpdates() {
  const { pending: isUpdatePending, ask } = usePendingUpdate();
  const pending = useRef(isUpdatePending);
  // When the person last entered the app: the launch, or the last return to the foreground.
  const enteredAt = useRef<number | null>(null);
  useEffect(() => {
    pending.current = isUpdatePending;
    if (shouldApplyOnEnter(isUpdatePending, ask, sinceEntered(enteredAt))) {
      void Updates.reloadAsync().catch(() => undefined);
    }
  }, [isUpdatePending, ask]);

  useEffect(() => {
    if (!Updates.isEnabled) return;
    let last: number | null = Date.now(); // the launch itself already checked (ON_LOAD)
    let leftAt: number | null = null;
    const check = (force = false) => {
      const now = Date.now();
      if (pending.current || (!force && !shouldCheck(last, now))) return;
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
      const first = leftAt == null;
      const away = first ? 0 : Date.now() - (leftAt as number);
      leftAt = null;
      // Opening the app (also after the location service started it in the background) or a
      // real return (not a photo picker) counts as entering it.
      const entering = first || away >= APPLY_AFTER_AWAY_MS;
      if (entering) enteredAt.current = Date.now();
      if (shouldApplyOnReturn(pending.current, away)) {
        void Updates.reloadAsync().catch(() => undefined);
        return;
      }
      // Each time the person enters the app it looks at once, so the newest update (which
      // carries every earlier one) is ready within seconds and applies right there.
      check(entering);
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
}
