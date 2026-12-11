// Pure rules for social notifications (unit-tested from src/features/friends/social-rules.test.ts).
// No Deno or Node APIs here so both runtimes can import it.

export type SocialEvent = 'friend_request' | 'friend_accepted' | 'circle_request' | 'moderation';

export const SOCIAL_EVENTS: readonly SocialEvent[] = [
  'friend_request',
  'friend_accepted',
  'circle_request',
  'moderation',
];

/** Events older than this are never notified (stops replaying an id to spam someone). */
export const MAX_EVENT_AGE_MS = 10 * 60_000;

export function isSocialEvent(value: unknown): value is SocialEvent {
  return typeof value === 'string' && (SOCIAL_EVENTS as readonly string[]).includes(value);
}

export function isRecent(at: string | null, now: Date): boolean {
  if (!at) return false;
  const age = now.getTime() - new Date(at).getTime();
  return age >= -60_000 && age <= MAX_EVENT_AGE_MS;
}

/** Only names travel through ntfy.sh, never anything else about the people involved. */
export function socialNotificationFor(input: {
  event: SocialEvent;
  actorName: string;
  circleName?: string | null;
}): { title: string; message: string; click: string; tags: string[] } {
  const name = input.actorName.trim() || 'Alguien';
  switch (input.event) {
    case 'friend_request':
      return {
        title: 'Presence',
        message: `${name} quiere ser tu amigo`,
        click: 'presence://friends',
        tags: ['wave'],
      };
    case 'friend_accepted':
      return {
        title: 'Presence',
        message: `${name} aceptó tu solicitud`,
        click: 'presence://friends',
        tags: ['handshake'],
      };
    case 'circle_request':
      return {
        title: 'Presence',
        message: input.circleName
          ? `${name} te invitó a «${input.circleName.trim()}»`
          : `${name} te invitó a un círculo`,
        click: 'presence://friends',
        tags: ['busts_in_silhouette'],
      };
    case 'moderation':
      // Never the reason or the moderator: those are only shown inside the app.
      return {
        title: 'Presence',
        message: 'Hay un aviso sobre tu cuenta',
        click: 'presence://settings/notices',
        tags: ['information_source'],
      };
  }
}
