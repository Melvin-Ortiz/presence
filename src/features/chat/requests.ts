import type { ConversationRow } from './model';

/** A message request someone sent me that I have not answered yet. */
export function isIncomingRequest(c: ConversationRow, myId: string | null | undefined): boolean {
  return c.request_state === 'pending' && !!c.request_by && c.request_by !== myId;
}

/** Requests live in their own inbox (like Signal or Instagram), out of the chat list. */
export function splitRequests(
  rows: readonly ConversationRow[],
  myId: string | null | undefined,
): { requests: ConversationRow[]; chats: ConversationRow[] } {
  const requests: ConversationRow[] = [];
  const chats: ConversationRow[] = [];
  for (const c of rows) (isIncomingRequest(c, myId) ? requests : chats).push(c);
  return { requests, chats };
}

/** What `direct_chat_status` returns. */
export type DirectChatStatus = {
  can_post: boolean;
  reason: 'blocked' | 'closed' | 'declined' | 'request_limit' | 'request_text_only' | null;
  request_state: 'pending' | 'accepted' | 'declined' | null;
  request_mine: boolean;
  sent_in_request: number;
};

export const REQUEST_MESSAGE_LIMIT = 3;

export type ComposerMode =
  | { kind: 'open' }
  | { kind: 'textOnly'; hint: string }
  | { kind: 'respond' }
  | { kind: 'closed'; note: string; unblock?: boolean };

/**
 * What the chat screen shows instead of (or on top of) the composer. A decline reads like any
 * closed chat so the sender is never told they were declined.
 */
export function composerMode(status: DirectChatStatus | null | undefined): ComposerMode {
  if (!status) return { kind: 'open' };
  if (status.request_state === 'pending' && !status.request_mine && status.can_post) {
    return { kind: 'respond' };
  }
  if (status.can_post) {
    if (status.reason === 'request_text_only') {
      const left = Math.max(0, REQUEST_MESSAGE_LIMIT - status.sent_in_request);
      return {
        kind: 'textOnly',
        hint:
          left === 1
            ? 'Te queda 1 mensaje hasta que acepte.'
            : `Te quedan ${left} mensajes hasta que acepte.`,
      };
    }
    return { kind: 'open' };
  }
  switch (status.reason) {
    case 'blocked':
      return { kind: 'closed', note: 'Bloqueaste a esta persona.', unblock: true };
    case 'request_limit':
      return { kind: 'closed', note: 'Espera a que acepte tu mensaje.' };
    default:
      return { kind: 'closed', note: 'No puedes escribir en este chat.' };
  }
}

/** Short line under a request in the inbox. */
export function requestPreview(c: ConversationRow): string {
  if (!c.last_body) return 'Quiere escribirte';
  const body = c.last_body.replace(/\s+/g, ' ').trim();
  return body.length > 60 ? `${body.slice(0, 59)}…` : body;
}
