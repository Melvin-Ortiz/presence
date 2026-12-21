// The phone's own location switch (not a permission). If it is off, no location reaches the
// task even with every permission granted, so the app asks to turn it on (docs/03, "Ubicación
// del teléfono apagada"). Chats keep working either way.
import * as Location from 'expo-location';
import { Linking, Platform } from 'react-native';

import { LOCATION_SERVICES } from '@/permissions/catalog';

import { handleBatch } from './upload';

export { LOCATION_SERVICES };

function within<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promise.catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

export async function locationServicesEnabled(): Promise<boolean> {
  return Location.hasServicesEnabledAsync().catch(() => true);
}

/**
 * Android shows the system "Turn on location" dialog without leaving the app.
 * iOS has no such dialog: the only option is to open Settings.
 * Resolves true if location ends up on.
 */
export async function askToEnableLocation(): Promise<boolean> {
  if (Platform.OS === 'android') {
    try {
      await Location.enableNetworkProviderAsync();
    } catch {
      // Dismissed: fall back to the system screen.
      await Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS').catch(() =>
        Linking.openSettings(),
      );
    }
  } else {
    await Linking.openSettings();
  }
  return locationServicesEnabled();
}

/**
 * One fresh fix sent right away, so the person appears on the map as soon as the app opens
 * instead of waiting for the next background batch. Quietly does nothing without permission,
 * with location off, or while paused (handleBatch checks the pause).
 */
export async function reportCurrentPosition(): Promise<boolean> {
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted || !(await locationServicesEnabled())) return false;
    // A cached fix only if it is recent and precise; otherwise ask for a fresh GPS fix.
    const last = await Location.getLastKnownPositionAsync({
      maxAge: 30_000,
      requiredAccuracy: 100,
    });
    // GPS first; if it needs longer (indoors, location just turned on), Wi-Fi or cell towers
    // answer in a second or two. That fix goes out with its real accuracy, so the map shows it
    // as approximate, and the open-app watch replaces it with the GPS fix when it comes.
    const fix =
      last ??
      (await within(
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        4_000,
      )) ??
      (await within(
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        8_000,
      ));
    if (!fix) return false;
    return (await handleBatch([fix], { immediate: true })) === 'sent';
  } catch {
    return false;
  }
}
