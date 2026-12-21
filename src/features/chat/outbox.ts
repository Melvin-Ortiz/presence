// Chat outbox: text messages written without connection. They show in the chat at once with a
// clock instead of a check, are kept on the phone, and go out in order as soon as there is a
// connection again (app opened, network back, chat opened). Each message id is chosen by the
// phone, so a retry after a lost answer finds the message already there instead of sending it
// twice. A message the server refuses (blocked, left the chat) is marked as not sent.
import { onlineManager } from '@tanstack/react-query';

import { uuid } from '@/features/alerts/outbox-rules';
import { errorKind } from '@/lib/errors';
import { queryClient } from '@/lib/query';

import { chatKeys, sendText } from './api';
import { upsertMessage, type Message } from './model';

const KEY = 'presence.chat_outbox.v1';
const FAILED_KEY = 'presence.chat_failed.v1';

/** React Query keys that hold the ids waiting and refused, so bubbles update by themselves. */
export const outboxKeys = { pending: ['chat-outbox'] as const, failed: ['chat-failed'] as const };

export type OutboxText = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  reply_to: string | null;
  created_at: string;
};

function readList<T>(key: string): T[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function read(): OutboxText[] {
  return readList<OutboxText>(KEY);
}

function write(items: OutboxText[]): void {
  if (items.length) localStorage.setItem(KEY, JSON.stringify(items));
  else localStorage.removeItem(KEY);
  queryClient.setQueryData(
    outboxKeys.pending,
    items.map((i) => i.id),
  );
}

function markFailed(id: string): void {
  const failed = [...new Set([...readList<string>(FAILED_KEY), id])].slice(-200);
  localStorage.setItem(FAILED_KEY, JSON.stringify(failed));
  queryClient.setQueryData(outboxKeys.failed, failed);
}

export function pendingIds(): string[] {
  return read().map((i) => i.id);
}

export function failedIds(): string[] {
  return readList<string>(FAILED_KEY);
}

function randomId(): string {
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (c?.getRandomValues) {
    const bytes = c.getRandomValues(new Uint8Array(32));
    let i = 0;
    return uuid(() => bytes[i++ % 32] / 256);
  }
  return uuid();
}

/** A new id for a text message, chosen before the first try. */
export function newMessageId(): string {
  return randomId();
}

/** The message as the chat shows it while it waits. */
export function asMessage(item: OutboxText): Message {
  return {
    id: item.id,
    conversation_id: item.conversation_id,
    sender_id: item.sender_id,
    kind: 'text',
    body: item.body,
    payload: null,
    created_at: item.created_at,
    deleted_at: null,
    reply_to: item.reply_to,
  };
}

/** Keeps a text message to send later and shows it in its chat now. */
export function queueText(item: Omit<OutboxText, 'created_at'>): Message {
  const full: OutboxText = {
    ...item,
    body: item.body.trim(),
    created_at: new Date().toISOString(),
  };
  write([...read().filter((i) => i.id !== full.id), full]);
  const message = asMessage(full);
  queryClient.setQueryData<Message[]>(chatKeys.messages(full.conversation_id), (old) =>
    upsertMessage(old ?? [], message),
  );
  return message;
}

/** Waiting messages of one chat, to show them even before the chat's messages load. */
export function queuedFor(conversationId: string): Message[] {
  return read()
    .filter((i) => i.conversation_id === conversationId)
    .map(asMessage);
}

function isDuplicate(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === '23505';
}

let flushing = false;

/** Sends the waiting messages in order. Stops at the first network failure. */
export async function flushOutbox(): Promise<void> {
  if (flushing || !onlineManager.isOnline() || read().length === 0) return;
  flushing = true;
  const touched = new Set<string>();
  try {
    for (const item of read()) {
      try {
        const sent = await sendText(
          item.conversation_id,
          item.sender_id,
          item.body,
          item.reply_to,
          item.id,
        );
        queryClient.setQueryData<Message[]>(chatKeys.messages(item.conversation_id), (old) =>
          upsertMessage(old ?? [], sent),
        );
      } catch (e) {
        if (errorKind(e) === 'offline') break;
        if (!isDuplicate(e)) markFailed(item.id);
      }
      touched.add(item.conversation_id);
      write(read().filter((i) => i.id !== item.id));
    }
  } finally {
    flushing = false;
    if (touched.size) {
      void queryClient.invalidateQueries({ queryKey: chatKeys.list });
      for (const id of touched)
        void queryClient.invalidateQueries({ queryKey: chatKeys.messages(id) });
    }
  }
}

/** Sign-out: nothing of this account stays on the phone. */
export function forgetOutbox(): void {
  localStorage.removeItem(KEY);
  localStorage.removeItem(FAILED_KEY);
}
