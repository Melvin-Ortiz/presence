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
): Recipient[] {
  return members.filter((m) => {
    if (m.user_id === senderId || m.muted) return false;
    if (!m.ntfy_topic && !m.push_tokens?.length) return false;
    if (!m.last_read_at) return true;
    return now.getTime() - new Date(m.last_read_at).getTime() > OPEN_CHAT_WINDOW_MS;
  });
}

export function isFresh(createdAt: string, now: Date): boolean {
  const age = now.getTime() - new Date(createdAt).getTime();
  return age >= -60_000 && age <= MAX_MESSAGE_AGE_MS;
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
}): { title: string; message: string; click: string; tags: string[] } {
  const name = input.senderName.trim() || 'Alguien';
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
