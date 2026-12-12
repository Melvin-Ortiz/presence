// Starts/stops background sharing. Called from the UI after permissions are granted.
import * as Location from 'expo-location';
import { AppState, Platform } from 'react-native';

import PresenceDevice from '../../modules/presence-device';
import { readBattery } from './battery';
import { LOCATION_TASK, SERVICE_NOTIFICATION } from './config';
import { chosenMode, effectiveMode, modeOptions, type AccuracyLevel } from './modes';

const ACCURACY: Record<AccuracyLevel, Location.LocationAccuracy> = {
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
let applied: string | null = null;

async function currentOptions(): Promise<Location.LocationTaskOptions> {
  const mode = effectiveMode(chosenMode(), await readBattery());
  const o = modeOptions(mode, mapOpen, Platform.OS === 'ios' ? 'ios' : 'android');
  return { ...BASE, ...o, accuracy: ACCURACY[o.accuracy] };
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
    // Android 12+ refuses to (re)start a foreground service while the app is in the background,
    // e.g. when the map closes as the app goes away. The running task keeps its old options;
    // the new ones are applied when the app is back in front.
    if (/foreground service/i.test(String((e as Error)?.message ?? e))) {
      applied = null;
      deferred = true;
      return;
    }
    applied = null;
    throw e;
  }
}

let deferred = false;
AppState.addEventListener('change', (state) => {
  if (state !== 'active' || !deferred) return;
  deferred = false;
  void isSharingRunning().then((running) => (running ? apply() : undefined));
});

/** High accuracy while the map is on screen (docs/02). */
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
