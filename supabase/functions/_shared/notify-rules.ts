// Pure rules for message notifications (unit-tested from src/features/chat/notify-rules.test.ts).
// No Deno or Node APIs here so both runtimes can import it.

export type Recipient = {
  user_id: string;
  muted: boolean;
  last_read_at: string | null;
  ntfy_topic: string | null;
  /** Expo push tokens of their Android devices; direct push is tried before ntfy. */
  push_tokens?: string[];
};

/** Someone who marked the chat read this recently has it open: do not notify them. */
export const OPEN_CHAT_WINDOW_MS = 30_000;

/** Old messages are never notified (stops replaying a message id to spam people). */
export const MAX_MESSAGE_AGE_MS = 5 * 60_000;

export function pickRecipients(
  members: readonly Recipient[],
  senderId: string,
  now: Date,
  /** SOS: reaches everyone, even a muted chat or one that is open right now. */
  urgent = false,
): Recipient[] {
  return members.filter((m) => {
    if (m.user_id === senderId) return false;
    if (!m.ntfy_topic && !m.push_tokens?.length) return false;
    if (urgent) return true;
    if (m.muted) return false;
    if (!m.last_read_at) return true;
    return now.getTime() - new Date(m.last_read_at).getTime() > OPEN_CHAT_WINDOW_MS;
  });
}

export function isFresh(createdAt: string, now: Date): boolean {
  const age = now.getTime() - new Date(createdAt).getTime();
  return age >= -60_000 && age <= MAX_MESSAGE_AGE_MS;
}

/** Messages with a meaning of their own (D35): SOS and arrivals, low battery, places. */
export type LocationEvent =
  | 'sos'
  | 'arrived'
  | 'battery_low'
  | 'place_arrived'
  | 'place_left'
  | 'trip'
  | 'meeting_point'
  | 'still';

const EVENTS: readonly string[] = [
  'sos',
  'arrived',
  'battery_low',
  'place_arrived',
  'place_left',
  'trip',
  'meeting_point',
  'still',
];

/** The event of a location message's payload, if it is one the app knows. */
export function locationEvent(payload: unknown): LocationEvent | null {
  const e = (payload as { event?: unknown } | null)?.event;
  return typeof e === 'string' && EVENTS.includes(e) ? (e as LocationEvent) : null;
}

/**
 * Notification without the message text: ntfy.sh sees and caches what it relays
 * (docs/09-decisiones.md, D10 and open question 2).
 */
export function notificationFor(input: {
  kind: string;
  senderName: string;
  conversationId: string;
  conversationTitle: string | null;
  /** First message of a message request (docs/SOCIAL.md, phase 2). */
  request?: boolean;
  /**
   * Payload of a location message: SOS, arrivals and low battery have their own text. The place
   * name stays out, like the message text (D10): ntfy.sh sees what it relays.
   */
  payload?: unknown;
}): { title: string; message: string; click: string; tags: string[]; priority?: number } {
  const name = input.senderName.trim() || 'Alguien';
  const event = locationEvent(input.payload);
  if (event) {
    const message =
      event === 'sos'
        ? input.kind === 'location'
          ? `🚨 ${name} pidió ayuda (SOS). Toca para ver dónde está.`
          : `🚨 ${name} pidió ayuda (SOS). Toca para abrir el chat.`
        : event === 'arrived'
          ? `${name} llegó bien`
          : event === 'battery_low'
            ? `${name} tiene poca batería`
            : event === 'place_arrived'
              ? `${name} llegó a uno de sus lugares`
              : event === 'place_left'
                ? `${name} salió de uno de sus lugares`
                : event === 'trip'
                  ? `${name} va en camino`
                  : event === 'meeting_point'
                    ? `${name} fijó un punto de encuentro`
                    : `${name} lleva mucho tiempo sin moverse`;
    return {
      title: input.conversationTitle ? `Presence · ${input.conversationTitle}` : 'Presence',
      message,
      click: `presence://chats/${input.conversationId}`,
      tags:
        event === 'sos'
          ? ['rotating_light']
          : event === 'battery_low'
            ? ['battery']
            : ['round_pushpin'],
      // ntfy: 5 = urgent (long vibration, bypasses Do Not Disturb where allowed).
      ...(event === 'sos' ? { priority: 5 } : {}),
    };
  }
  if (input.request) {
    return {
      title: 'Presence',
      message: `${name} te envió una solicitud de mensaje`,
      click: 'presence://chats/requests',
      tags: ['envelope'],
    };
  }
  const message =
    input.kind === 'location'
      ? `${name} compartió su ubicación`
      : input.kind === 'image'
        ? `${name} envió una foto`
        : input.kind === 'audio'
          ? `${name} envió una nota de voz`
          : input.kind === 'sticker'
            ? `${name} envió un sticker`
            : `Nuevo mensaje de ${name}`;
  return {
    title: input.conversationTitle ? `Presence · ${input.conversationTitle}` : 'Presence',
    message,
    click: `presence://chats/${input.conversationId}`,
    tags:
      input.kind === 'location'
        ? ['round_pushpin']
        : input.kind === 'image'
          ? ['camera']
          : input.kind === 'audio'
            ? ['microphone']
            : ['speech_balloon'],
  };
}
