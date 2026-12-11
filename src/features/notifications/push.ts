// Direct push on Android through the Expo push service (docs/PUSH-ANDROID.md). Free, and the
// person installs nothing else. It stays off until the build carries a Firebase config, so every
// function here is safe to call anywhere: it just reports "unavailable".
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

import { readPref, shouldRegister, writePref } from './push-model';

const CHANNEL_ID = 'messages';

/** True on Android builds made with a Firebase config (app.config.ts sets the flag). */
export function pushSupported(): boolean {
  return Platform.OS === 'android' && Constants.expoConfig?.extra?.pushEnabled === true;
}

async function permission() {
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

async function tokenForThisPhone(): Promise<string | null> {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  if (!projectId) return null;
  // Android 13+ asks for permission only after a channel exists.
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Mensajes',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#4F46E5',
  });
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  return data;
}

/** Never throws: a phone without Google services, no network or a stale build just stays off. */
async function register(): Promise<boolean> {
  try {
    const token = await tokenForThisPhone();
    if (!token) return false;
    const { error } = await supabase.rpc('register_push_token', { device_token: token });
    return !error;
  } catch {
    return false;
  }
}

/** On app start and when it returns to the front: keep this phone's token fresh. */
export async function refreshPush(userId: string): Promise<void> {
  if (!pushSupported()) return;
  if (!shouldRegister(readPref(userId), await permission())) return;
  await register();
}

export type PushState = 'unavailable' | 'on' | 'off' | 'blocked';

/** What the settings switch shows. "blocked": the system denied notifications. */
export async function pushState(userId: string): Promise<PushState> {
  if (!pushSupported()) return 'unavailable';
  if (readPref(userId) === 'off') return 'off';
  return (await permission()) === 'granted' ? 'on' : 'blocked';
}

/** The switch turned on: ask for permission if needed, then register. */
export async function enablePush(userId: string): Promise<PushState> {
  if (!pushSupported()) return 'unavailable';
  let status = await permission();
  if (status !== 'granted') {
    // Android 13+ needs a channel before it shows the prompt.
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Mensajes',
      importance: AndroidImportance.HIGH,
    });
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  if (status !== 'granted') return 'blocked';
  writePref(userId, 'on');
  return (await register()) ? 'on' : 'unavailable';
}

/** The switch turned off: forget this phone so alerts go back to ntfy. */
export async function disablePush(userId: string): Promise<void> {
  writePref(userId, 'off');
  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
    if (!projectId) return;
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    await supabase.rpc('unregister_push_token', { device_token: data });
  } catch {
    // Offline: the server drops a token that Expo reports as dead.
  }
}

/** On sign-out: this phone must not keep receiving the previous account's alerts. */
export async function forgetPushOnSignOut(): Promise<void> {
  if (!pushSupported()) return;
  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
    if (!projectId) return;
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    await supabase.rpc('unregister_push_token', { device_token: data });
  } catch {
    // Best effort; registering again under the next account moves the token.
  }
}
