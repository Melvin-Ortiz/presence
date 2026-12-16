// Location task options per mode (docs/02 "Flujo de ubicación"; battery saver from phase 5).
// Pure: returns plain numbers so it can be tested without native modules.

export type SharingMode = 'normal' | 'saver';
export type AccuracyLevel = 'best' | 'high' | 'balanced' | 'low';

export type ModeOptions = {
  accuracy: AccuracyLevel;
  distanceInterval: number;
  timeInterval: number;
  deferredUpdatesInterval: number;
  deferredUpdatesDistance: number;
};

/** Below this battery level (and not charging) the saver mode turns on by itself. */
export const AUTO_SAVER_BELOW = 0.15;

export function effectiveMode(
  chosen: SharingMode,
  battery: { level: number | null; charging: boolean | null },
): SharingMode {
  if (chosen === 'saver') return 'saver';
  if (battery.level != null && battery.level < AUTO_SAVER_BELOW && !battery.charging)
    return 'saver';
  return 'normal';
}

export type Os = 'android' | 'ios';

/**
 * Task options (docs/02, D24, D26 and D31). Instant while the app is open, real time on the
 * move, frugal otherwise:
 * - App open (any screen): the best fix the phone can give, every ~1 s, handed over and sent at
 *   once. Battery saver does not apply here: it only slows the background.
 * - Moving with the app closed: a precise fix every ~1 s, handed over and sent at once.
 * - Still with the app closed: a fix every ~10 s, handed over at once, so the start of a trip
 *   is noticed within seconds and the task switches to the moving pace by itself.
 * - Saver with the app closed: every ~2 min, uploaded every ~5 min.
 * expo-location on Android only hands over a deferred batch once BOTH deferredUpdatesInterval
 * and deferredUpdatesDistance are reached, so the deferred distance is always 0 or standing
 * still would never report. Android paces by time (distanceInterval 0); iOS ignores
 * timeInterval: still, a small distance filter keeps it quiet; live, no filter (~1 fix/s).
 */
export function modeOptions(
  mode: SharingMode,
  appOpen: boolean,
  os: Os = 'android',
  moving = false,
): ModeOptions {
  const ios = os === 'ios';
  if (appOpen) {
    return {
      accuracy: 'best',
      distanceInterval: 0,
      timeInterval: LIVE_INTERVAL_MS,
      deferredUpdatesInterval: 0,
      deferredUpdatesDistance: 0,
    };
  }
  if (mode === 'saver') {
    return {
      // Never 'low': on Android it means cell towers only, often a kilometer or more off.
      accuracy: 'balanced',
      distanceInterval: ios ? 50 : 0,
      timeInterval: 120_000,
      deferredUpdatesInterval: 300_000,
      deferredUpdatesDistance: 0,
    };
  }
  if (moving) {
    return {
      accuracy: 'high',
      distanceInterval: 0,
      timeInterval: LIVE_INTERVAL_MS,
      deferredUpdatesInterval: 0,
      deferredUpdatesDistance: 0,
    };
  }
  return {
    accuracy: 'balanced',
    distanceInterval: ios ? 10 : 0,
    timeInterval: 10_000,
    deferredUpdatesInterval: 0,
    deferredUpdatesDistance: 0,
  };
}

/** Pace of fixes with the app open or on the move. */
export const LIVE_INTERVAL_MS = 1_000;

const MODE_KEY = 'presence.sharing_mode.v1';

export function chosenMode(storage: Pick<Storage, 'getItem'> = localStorage): SharingMode {
  return storage.getItem(MODE_KEY) === 'saver' ? 'saver' : 'normal';
}

export function saveChosenMode(
  mode: SharingMode,
  storage: Pick<Storage, 'setItem'> = localStorage,
) {
  storage.setItem(MODE_KEY, mode);
}
