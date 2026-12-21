// "Tu ubicación lleva 1 h sin subir": a local notification scheduled ahead of time. Each
// successful upload pushes it back one hour; if uploads stop (iOS killed the app, no signal),
// it fires by itself, because a closed app cannot react (docs/02, "Límites reales").
// It is a reminder, not an alarm: at most once a day and without sound or vibration.
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

const ID = 'presence-stale-location';
const CHANNEL_ID = 'stale-location';
export const STALE_ALARM_SECONDS = 3600;

/** After it has shown, the next one waits at least this long. */
export const STALE_ALARM_GAP_MS = 24 * 3600 * 1000;

const DUE_KEY = 'presence.stale_alarm_due.v1';
const SHOWN_KEY = 'presence.stale_alarm_shown.v1';

export const STALE_ALARM_TEXT = {
  title: 'Tu ubicación no se actualiza',
  body: 'Sin enviarse desde hace 1 h. Abre Presence para que te vean.',
} as const;

type KeyValue = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** A due time already passed means the warning was shown: an upload would have moved it. */
function noteShown(storage: KeyValue, now: number): void {
  const due = Number(storage.getItem(DUE_KEY)) || 0;
  if (due > 0 && due <= now) storage.setItem(SHOWN_KEY, String(due));
}

/** When the next warning may fire (ms): an hour from now, and a day after the last one shown. */
export function nextStaleAlarmAt(storage: KeyValue, now: number): number {
  noteShown(storage, now);
  const hour = now + STALE_ALARM_SECONDS * 1000;
  const shown = Number(storage.getItem(SHOWN_KEY)) || 0;
  return shown > 0 ? Math.max(hour, shown + STALE_ALARM_GAP_MS) : hour;
}

let channelReady = false;
async function quietChannel(): Promise<void> {
  if (Platform.OS !== 'android' || channelReady) return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Ubicación sin actualizar',
    importance: AndroidImportance.LOW,
    sound: null,
    vibrationPattern: null,
    enableVibrate: false,
  });
  channelReady = true;
}

export async function rescheduleStaleAlarm(storage: KeyValue = localStorage): Promise<void> {
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  const now = Date.now();
  const at = nextStaleAlarmAt(storage, now);
  await quietChannel().catch(() => undefined);
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => undefined);
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { title: STALE_ALARM_TEXT.title, body: STALE_ALARM_TEXT.body, sound: false },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.round((at - now) / 1000),
      channelId: CHANNEL_ID,
    },
  });
  storage.setItem(DUE_KEY, String(at));
}

/** On pause, sign-out or account deletion: silence is expected, so no warning. */
export async function cancelStaleAlarm(storage: KeyValue = localStorage): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => undefined);
  noteShown(storage, Date.now());
  storage.removeItem(DUE_KEY);
}
