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

export function modeOptions(mode: SharingMode, mapOpen: boolean): ModeOptions {
  if (mode === 'saver') {
    // ~5 min or 250 m: still useful to see where someone is, far fewer GPS fixes.
    return {
      accuracy: mapOpen ? 'balanced' : 'low',
      distanceInterval: 250,
      timeInterval: 300_000,
      deferredUpdatesInterval: 300_000,
      deferredUpdatesDistance: 250,
    };
  }
  return {
    accuracy: mapOpen ? 'high' : 'balanced',
    distanceInterval: 50,
    timeInterval: 60_000,
    deferredUpdatesInterval: 60_000,
    deferredUpdatesDistance: 50,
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
