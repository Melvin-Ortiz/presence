// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// Sends a direct notification to a person's Android devices through the Expo push service
// (free, no account for the person). Dead tokens are removed. Never logs tokens or content.
import {
  acceptedByExpo,
  buildPushMessages,
  deadTokens,
  EXPO_PUSH_URL,
  type PushContent,
  type PushTicket,
} from './push-rules.ts';

const PUSH_TIMEOUT_MS = 8000;

// deno-lint-ignore no-explicit-any
type Db = any;

/**
 * Returns true when Expo accepted the notification for at least one device. When it returns
 * false the caller falls back to ntfy.
 */
export async function sendPush(
  db: Db,
  tokens: readonly string[],
  n: PushContent,
): Promise<boolean> {
  if (tokens.length === 0) return false;
  const res = await fetch(EXPO_PUSH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(buildPushMessages(tokens, n)),
    signal: AbortSignal.timeout(PUSH_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`expo push ${res.status}`);
  const body = (await res.json()) as { data?: PushTicket[] };
  const tickets = Array.isArray(body.data) ? body.data : [];
  const dead = deadTokens(tokens, tickets);
  if (dead.length > 0) await db.from('push_tokens').delete().in('token', dead);
  return acceptedByExpo(tickets);
}
