// Native permission reads/requests. All texts shown to people come from catalog.ts.
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { Linking, Platform as RNPlatform } from 'react-native';

import PresenceDevice from '../../modules/presence-device';
import type { PermissionId, Platform } from './catalog';
import { detectManufacturer, type ManufacturerId } from './manufacturers';
import { fixAction, fromResponse, preciseState, type Snapshot } from './status';

export const currentPlatform: Platform = RNPlatform.OS === 'ios' ? 'ios' : 'android';

export function currentManufacturer(): ManufacturerId {
  return detectManufacturer(Device.manufacturer);
}

async function readBattery(): Promise<Snapshot['battery']> {
  if (!PresenceDevice) return 'undetermined';
  return PresenceDevice.isIgnoringBatteryOptimizations() ? 'granted' : 'denied';
}

async function readBackgroundRefresh(): Promise<Snapshot['background_refresh']> {
  if (!PresenceDevice) return 'undetermined';
  const status = await PresenceDevice.getBackgroundRefreshStatus();
  // "restricted" (parental controls / Low Power Mode) and "denied" are both fixed in Settings.
  return status === 'available' ? 'granted' : 'blocked';
}

/** Reads every permission that applies to this platform. Never shows a dialog. */
export async function readSnapshot(): Promise<Snapshot> {
  const [fg, bg, notif, activity] = await Promise.all([
    Location.getForegroundPermissionsAsync(),
    Location.getBackgroundPermissionsAsync(),
    Notifications.getPermissionsAsync(),
    Location.getMotionActivityPermissionsAsync(),
  ]);
  const foreground = fromResponse(fg);
  const accuracy = currentPlatform === 'ios' ? fg.ios?.accuracy : fg.android?.accuracy;
  const snapshot: Snapshot = {
    location_foreground: foreground,
    location_background: fromResponse(bg),
    location_precise: preciseState(currentPlatform, foreground, accuracy),
    notifications: fromResponse(notif),
    activity: fromResponse(activity),
  };
  if (currentPlatform === 'android') snapshot.battery = await readBattery();
  else snapshot.background_refresh = await readBackgroundRefresh();
  return snapshot;
}

function packageName(): string {
  return Constants.expoConfig?.android?.package ?? 'com.presence.app';
}

async function request(id: PermissionId): Promise<void> {
  switch (id) {
    case 'location_foreground':
    case 'location_precise':
      // On Android 12+ asking again lets the person upgrade "Aproximada" to "Precisa".
      await Location.requestForegroundPermissionsAsync();
      return;
    case 'location_background': {
      // Android and iOS both require the foreground grant first.
      const fg = await Location.getForegroundPermissionsAsync();
      if (!fg.granted) await Location.requestForegroundPermissionsAsync();
      await Location.requestBackgroundPermissionsAsync();
      return;
    }
    case 'notifications':
      await Notifications.requestPermissionsAsync();
      return;
    case 'battery':
      await IntentLauncher.startActivityAsync(
        IntentLauncher.ActivityAction.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
        { data: `package:${packageName()}` },
      );
      return;
    case 'background_refresh':
      await Linking.openSettings();
      return;
    case 'activity':
      await Location.requestMotionActivityPermissionsAsync();
      return;
  }
}

/**
 * Shows the system dialog or opens Settings. Call it only from an explanation screen
 * (onboarding step or "Estado de permisos"), never on its own.
 */
export async function fixPermission(id: PermissionId, snapshot: Snapshot): Promise<void> {
  const action = fixAction(snapshot[id]);
  if (action === 'none') return;
  if (action === 'settings') {
    await Linking.openSettings();
    return;
  }
  try {
    await request(id);
  } catch {
    // Some OEM builds reject the battery intent: fall back to the app's settings page.
    await Linking.openSettings();
  }
}
