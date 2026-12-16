// Alerts outbox (D35). SOS, "Llegué", places and low battery are saved on the phone first and
// sent from here, so a tunnel, a basement or airplane mode delays them instead of losing them.
// Each message id is chosen before the first try: a retry after a lost answer is a no-op on the
// server (on conflict do nothing) and notify-message only notifies once (notified_at).
import { supabase } from '@/lib/supabase';

import {
  addItem,
  isExpired,
  retryDelay,
  textToSend,
  uuid,
  type OutboxItem,
  type Point,
  type Target,
} from './outbox-rules';
import { circleChats, pausedCircles } from './send';

import type { LocationEvent } from '../../../supabase/functions/_shared/notify-rules';

const KEY = 'presence.alerts_outbox.v1';

function randomId(): string {
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (c?.getRandomValues) {
    const bytes = c.getRandomValues(new Uint8Array(32));
    let i = 0;
    return uuid(() => bytes[i++ % 32] / 256);
  }
  return uuid();
}

function read(): OutboxItem[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(items: readonly OutboxItem[]): void {
  if (items.length === 0) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, JSON.stringify(items));
}

export function pendingAlerts(): number {
  return read().length;
}

/** Sign-out: nothing of this person stays queued on the phone. */
export function forgetAlerts(): void {
  localStorage.removeItem(KEY);
}

async function chatsFor(target: Target, userId: string): Promise<string[]> {
  const chats = await circleChats();
  if (target.kind === 'all') return chats.map((c) => c.id);
  const paused = await pausedCircles(userId);
  if (target.kind === 'live') return chats.filter((c) => !paused.has(c.circle_id)).map((c) => c.id);
  return chats
    .filter((c) => c.circle_id === target.circleId)
    .filter((c) => !target.onlyIfLive || !paused.has(c.circle_id))
    .map((c) => c.id);
}

/** Sends one item. Returns how many chats it reached (0 = nobody to tell). Throws offline. */
async function deliver(item: OutboxItem, userId: string, now: number): Promise<number> {
  if (!item.ids) {
    const chats = await chatsFor(item.target, userId);
    item.ids = Object.fromEntries(chats.map((c) => [c, randomId()]));
    // Saved before sending: if the answer is lost, the retry reuses the same ids.
    write(read().map((i) => (i.id === item.id ? item : i)));
  }
  const entries = Object.entries(item.ids);
  if (entries.length === 0) return 0;
  const rows = entries.map(([conversation_id, id]) =>
    item.point
      ? {
          id,
          conversation_id,
          sender_id: userId,
          kind: 'location',
          payload: { ...item.point, event: item.event, ...item.extra, at: item.at },
        }
      : {
          id,
          conversation_id,
          sender_id: userId,
          kind: 'text',
          body: textToSend(item, now),
          payload: { event: item.event, ...item.extra, at: item.at },
        },
  );
  const { error } = await supabase
    .from('messages')
    .upsert(rows, { onConflict: 'id', ignoreDuplicates: true });
  if (error) throw error;
  await Promise.allSettled(
    entries.map(([, id]) =>
      supabase.functions.invoke('notify-message', { method: 'POST', body: { message_id: id } }),
    ),
  );
  return entries.length;
}

let flushing: Promise<void> | null = null;
/** How many chats each item reached, for the screen that sent it. */
const delivered = new Map<string, number>();
let timer: ReturnType<typeof setTimeout> | null = null;
let tries = 0;

function scheduleRetry(): void {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    void flushAlerts();
  }, retryDelay(++tries));
}

/** Sends everything waiting. Safe to call often: one flush runs at a time. */
export function flushAlerts(): Promise<void> {
  if (flushing) return flushing;
  flushing = (async () => {
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) return;
    const now = Date.now();
    let failed = false;
    for (const item of read()) {
      if (isExpired(item, now)) {
        write(read().filter((i) => i.id !== item.id));
        continue;
      }
      try {
        delivered.set(item.id, await deliver(item, userId, now));
        write(read().filter((i) => i.id !== item.id));
      } catch {
        failed = true;
        write(read().map((i) => (i.id === item.id ? { ...i, tries: i.tries + 1 } : i)));
      }
    }
    if (failed) scheduleRetry();
    else tries = 0;
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

export type AlertResult = { sent: number; queued: boolean };

/**
 * Saves the alert and tries to send it now. queued = no connection yet: it goes out on its own
 * when there is signal (also with the app closed, on the next location update).
 */
export async function sendAlert(input: {
  event: LocationEvent;
  target: Target;
  point?: Point | null;
  text?: string | null;
  extra?: { place?: string; battery?: number };
}): Promise<AlertResult> {
  const now = Date.now();
  const item: OutboxItem = {
    id: randomId(),
    event: input.event,
    target: input.target,
    point: input.point ?? null,
    text: input.text ?? null,
    extra: input.extra ?? {},
    at: now,
    ids: null,
    tries: 0,
  };
  write(addItem(read(), item, now));
  const waiting = () => read().some((i) => i.id === item.id);
  await flushAlerts().catch(() => undefined);
  // A flush that was already running may have started before this item was saved.
  if (waiting() && !delivered.has(item.id)) await flushAlerts().catch(() => undefined);
  if (waiting()) return { sent: 0, queued: true };
  const sent = delivered.get(item.id) ?? 0;
  delivered.delete(item.id);
  return { sent, queued: false };
}
