// Starts/stops background sharing. Called from the UI after permissions are granted.
import * as Location from 'expo-location';
import { Platform } from 'react-native';

import PresenceDevice from '../../modules/presence-device';
import { LOCATION_TASK, SERVICE_NOTIFICATION } from './config';

const OPTIONS: Location.LocationTaskOptions = {
  accuracy: Location.Accuracy.Balanced,
  distanceInterval: 50,
  timeInterval: 60_000,
  deferredUpdatesInterval: 60_000,
  deferredUpdatesDistance: 50,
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

let precision: 'high' | 'balanced' = 'balanced';

/**
 * High accuracy while the map is on screen, Balanced otherwise (docs/02). Calling
 * startLocationUpdatesAsync on a running task only updates its options.
 */
export async function setMapPrecision(high: boolean): Promise<void> {
  const next = high ? 'high' : 'balanced';
  if (next === precision || !(await isSharingRunning())) return;
  precision = next;
  await Location.startLocationUpdatesAsync(LOCATION_TASK, {
    ...OPTIONS,
    accuracy: high ? Location.Accuracy.High : Location.Accuracy.Balanced,
  });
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
  if (!(await isSharingRunning())) {
    await Location.startLocationUpdatesAsync(LOCATION_TASK, OPTIONS);
  }
  rememberForBoot(true);
  return true;
}

/** Used on sign-out and account deletion: nothing keeps running for a signed-out person. */
export async function stopSharing(): Promise<void> {
  rememberForBoot(false);
  precision = 'balanced';
  if (await isSharingRunning()) await Location.stopLocationUpdatesAsync(LOCATION_TASK);
}
