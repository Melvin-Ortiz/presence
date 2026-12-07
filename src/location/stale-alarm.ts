// "Tu ubicación lleva 1 h sin subir": a local notification scheduled ahead of time. Each
// successful upload pushes it back one hour; if uploads stop (iOS killed the app, no signal),
// it fires by itself, because a closed app cannot react (docs/02, "Límites reales").
import * as Notifications from 'expo-notifications';

const ID = 'presence-stale-location';
export const STALE_ALARM_SECONDS = 3600;

export const STALE_ALARM_TEXT = {
  title: 'Tu ubicación no se actualiza',
  body: 'Lleva más de 1 hora sin enviarse. Abre Presence para que tu círculo vuelva a verte.',
} as const;

export async function rescheduleStaleAlarm(): Promise<void> {
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => undefined);
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { title: STALE_ALARM_TEXT.title, body: STALE_ALARM_TEXT.body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: STALE_ALARM_SECONDS,
    },
  });
}

/** On pause, sign-out or account deletion: silence is expected, so no warning. */
export async function cancelStaleAlarm(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => undefined);
}
