// Starts/stops background sharing. Called from the UI after permissions are granted.
import * as Location from 'expo-location';
import { AppState, Platform } from 'react-native';

import PresenceDevice from '../../modules/presence-device';
import { readBattery } from './battery';
import { LOCATION_TASK, SERVICE_NOTIFICATION } from './config';
import { chosenMode, effectiveMode, modeOptions, type AccuracyLevel } from './modes';

const ACCURACY: Record<AccuracyLevel, Location.LocationAccuracy> = {
  best: Location.Accuracy.BestForNavigation,
  high: Location.Accuracy.High,
  balanced: Location.Accuracy.Balanced,
  low: Location.Accuracy.Low,
};

const BASE: Location.LocationTaskOptions = {
  activityType: Location.ActivityType.Other,
  pausesUpdatesAutomatically: false,
  showsBackgroundLocationIndicator: true,
  foregroundService: {
    notificationTitle: SERVICE_NOTIFICATION.title,
    notificationBody: SERVICE_NOTIFICATION.body,
    killServiceOnDestroy: false,
  },
};

function rememberForBoot(enabled: boolean) {
  if (Platform.OS !== 'android') return;
  PresenceDevice?.setRestartOnBoot(
    enabled,
    LOCATION_TASK,
    SERVICE_NOTIFICATION.title,
    SERVICE_NOTIFICATION.body,
  );
}

let mapOpen = false;
let moving = false;
let appActive = AppState.currentState === 'active';
let applied: string | null = null;

async function currentOptions(): Promise<Location.LocationTaskOptions> {
  const mode = effectiveMode(chosenMode(), await readBattery());
  const o = modeOptions(
    mode,
    appActive || mapOpen,
    Platform.OS === 'ios' ? 'ios' : 'android',
    moving,
  );
  return { ...BASE, ...o, accuracy: ACCURACY[o.accuracy] };
}

function isForegroundServiceRefusal(e: unknown): boolean {
  return /foreground service/i.test(String((e as Error)?.message ?? e));
}

/** (Re)applies options when they changed. On a running task this only updates its options. */
async function apply(force = false): Promise<void> {
  const options = await currentOptions();
  const key = JSON.stringify(options);
  if (!force && key === applied) return;
  applied = key;
  try {
    await Location.startLocationUpdatesAsync(LOCATION_TASK, options);
  } catch (e) {
    applied = null;
    if (!isForegroundServiceRefusal(e)) throw e;
    // Android 12+ refuses to (re)start a foreground service while the app is in the background,
    // e.g. when a trip starts with the phone in a pocket. The service that is already running
    // stays up, so only the location request is changed: expo-location updates it in place and
    // skips the foreground-service step while the app is in the background. The full options
    // are applied again as soon as the app is back in front.
    reapplyInFront = true;
    if (Platform.OS !== 'android') return;
    const { foregroundService: _service, ...requestOnly } = options;
    try {
      await Location.startLocationUpdatesAsync(LOCATION_TASK, requestOnly);
      applied = key;
    } catch {
      // Keep the old pace until the app is in front again.
    }
  }
}

let reapplyInFront = false;
// App open: instant pace on every screen; closed: back to the background pace (modes.ts).
AppState.addEventListener('change', (state) => {
  // iOS passes through 'inactive' for a moment (control center, a call banner): still open.
  const active = state === 'active' || state === 'inactive';
  if (active === appActive && !(active && reapplyInFront)) return;
  appActive = active;
  const force = active && reapplyInFront;
  if (active) reapplyInFront = false;
  void isSharingRunning()
    .then((running) => (running ? apply(force) : undefined))
    .catch(() => undefined);
});

/**
 * Called by the background task after each batch: on the move, a fix every second; still,
 * the slower pace (modes.ts). Changes the task only when the state flips.
 */
export async function setMoving(next: boolean): Promise<void> {
  if (next === moving) return;
  moving = next;
  if (await isSharingRunning()) await apply();
}

/** High accuracy, a fix every second, while the map is on screen (docs/02). */
export async function setMapPrecision(open: boolean): Promise<void> {
  mapOpen = open;
  if (await isSharingRunning()) await apply();
}

/** After toggling battery saver, or when the battery level crosses the auto-saver limit. */
export async function refreshSharingOptions(): Promise<void> {
  if (await isSharingRunning()) await apply();
}

export async function isSharingRunning(): Promise<boolean> {
  return Location.hasStartedLocationUpdatesAsync(LOCATION_TASK).catch(() => false);
}

/**
 * Starts the task if the background permission is granted. Returns false otherwise
 * (the permission banner explains what is missing). Safe to call repeatedly.
 */
export async function ensureSharing(): Promise<boolean> {
  const bg = await Location.getBackgroundPermissionsAsync();
  if (!bg.granted) return false;
  await apply(!(await isSharingRunning()));
  rememberForBoot(true);
  return true;
}

/** Used on sign-out and account deletion: nothing keeps running for a signed-out person. */
export async function stopSharing(): Promise<void> {
  rememberForBoot(false);
  applied = null;
  if (await isSharingRunning()) await Location.stopLocationUpdatesAsync(LOCATION_TASK);
}
