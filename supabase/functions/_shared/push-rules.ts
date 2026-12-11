// Pure rules for direct push notifications on Android through the Expo push service
// (unit-tested from src/features/notifications/push-rules.test.ts).
// No Deno or Node APIs here so both runtimes can import it.

export const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

/** Android notification channel created by the app (src/features/notifications/push.ts). */
export const PUSH_CHANNEL = 'messages';

/** A message stays queued for a day at most: an old "new message" is noise. */
export const PUSH_TTL_SECONDS = 24 * 60 * 60;

export type PushContent = { title: string; message: string; click: string };

export type PushMessage = {
  to: string;
  title: string;
  body: string;
  data: { url: string };
  channelId: string;
  priority: 'high';
  sound: 'default';
  ttl: number;
};

export type PushTicket = {
  status: 'ok' | 'error';
  id?: string;
  message?: string;
  details?: { error?: string };
};

/** Same text as the ntfy notification: names only, never the message itself. */
export function buildPushMessages(tokens: readonly string[], n: PushContent): PushMessage[] {
  return tokens.map((to) => ({
    to,
    title: n.title,
    body: n.message,
    data: { url: n.click },
    channelId: PUSH_CHANNEL,
    priority: 'high',
    sound: 'default',
    ttl: PUSH_TTL_SECONDS,
  }));
}

/** Tokens Expo says can never receive again: stop sending to them. Tickets keep message order. */
export function deadTokens(tokens: readonly string[], tickets: readonly PushTicket[]): string[] {
  return tokens.filter(
    (_, i) =>
      tickets[i]?.status === 'error' && tickets[i]?.details?.error === 'DeviceNotRegistered',
  );
}

/** True when Expo accepted the notification for at least one device. */
export function acceptedByExpo(tickets: readonly PushTicket[]): boolean {
  return tickets.some((t) => t.status === 'ok');
}
