// "Tu pausa termina pronto": a local notification 15 minutes before a timed pause ends, so
// nobody is surprised when their circle sees them again. Opt-out lives in localStorage.
import * as Notifications from 'expo-notifications';

import { reminderDelaySeconds } from './pause';

const ID = 'presence-pause-reminder';
const PREF_KEY = 'presence.pause_reminder.v1';

export const PAUSE_REMINDER_TEXT = {
  title: 'Tu pausa termina pronto',
  body: 'En 15 minutos tus círculos volverán a ver tu ubicación.',
} as const;

function storage(): Pick<Storage, 'getItem' | 'setItem'> | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

export function reminderEnabled(): boolean {
  return storage()?.getItem(PREF_KEY) !== 'off';
}

export function setReminderEnabled(on: boolean): void {
  storage()?.setItem(PREF_KEY, on ? 'on' : 'off');
}

/** Replaces any earlier reminder. Returns false when it was not scheduled. */
export async function schedulePauseReminder(until: string): Promise<boolean> {
  await cancelPauseReminder();
  const seconds = reminderDelaySeconds(until);
  if (seconds == null || !reminderEnabled()) return false;
  try {
    let perm = await Notifications.getPermissionsAsync();
    if (!perm.granted && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return false;
    await Notifications.scheduleNotificationAsync({
      identifier: ID,
      content: { title: PAUSE_REMINDER_TEXT.title, body: PAUSE_REMINDER_TEXT.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds },
    });
    return true;
  } catch {
    return false;
  }
}

export async function cancelPauseReminder(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => undefined);
}
