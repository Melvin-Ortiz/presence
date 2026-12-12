// Location task options per mode (docs/02 "Flujo de ubicación"; battery saver from phase 5).
// Pure: returns plain numbers so it can be tested without native modules.

export type SharingMode = 'normal' | 'saver';
export type AccuracyLevel = 'high' | 'balanced' | 'low';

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
 * Task options, tuned to be as close to real time as the OS allows (docs/02, D24 and D26):
 * - Map open: a fix every ~5 s, handed over at once (no deferral).
 * - Background: a fix every ~15 s, uploaded in batches every ~30 s.
 * - Saver: every ~2 min, uploaded every ~5 min.
 * expo-location on Android only hands over a deferred batch once BOTH deferredUpdatesInterval
 * and deferredUpdatesDistance are reached, so the deferred distance is always 0 or standing
 * still would never report. Android paces by time (distanceInterval 0); iOS ignores
 * timeInterval, so a small distance filter keeps it from firing every second.
 */
export function modeOptions(mode: SharingMode, mapOpen: boolean, os: Os = 'android'): ModeOptions {
  const ios = os === 'ios';
  if (mode === 'saver') {
    return {
      // Never 'low': on Android it means cell towers only, often a kilometer or more off.
      accuracy: 'balanced',
      distanceInterval: ios ? 50 : 0,
      timeInterval: 120_000,
      deferredUpdatesInterval: mapOpen ? 0 : 300_000,
      deferredUpdatesDistance: 0,
    };
  }
  if (mapOpen) {
    return {
      accuracy: 'high',
      distanceInterval: ios ? 5 : 0,
      timeInterval: 5_000,
      deferredUpdatesInterval: 0,
      deferredUpdatesDistance: 0,
    };
  }
  return {
    accuracy: 'balanced',
    distanceInterval: ios ? 10 : 0,
    timeInterval: 15_000,
    deferredUpdatesInterval: 30_000,
    deferredUpdatesDistance: 0,
  };
}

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
