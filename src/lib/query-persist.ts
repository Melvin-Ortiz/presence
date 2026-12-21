// Keeps the last circles, map, chats and messages on the phone, so the app opens and shows
// them without connection instead of a spinner (docs/02, "Sin conexión"). What is shown comes
// from the last time there was a connection; each screen refreshes it as soon as there is one.
// Stored per account and removed on sign-out, like the location queue.
import { dehydrate, hydrate, type DehydratedState, type Query } from '@tanstack/react-query';

import { queryClient } from './query';

const KEY = 'presence.query_cache.v1';

/** Older than this, the copy is not worth showing: start fresh. */
const MAX_AGE_MS = 14 * 24 * 3600 * 1000;

/** Messages kept per chat (the newest): enough to read back, small enough to save quickly. */
const MESSAGES_KEPT = 100;

/** Writes at most this often while queries change. */
const SAVE_EVERY_MS = 2_000;

/**
 * Queries worth having offline, by the first part of their key. Signed media links, permission
 * checks and the location queue count are left out: they expire or are read from the phone.
 */
const KEPT = new Set([
  'circles',
  'circle',
  'members',
  'profile',
  'map-members',
  'map-locations',
  'map-extras',
  'conversations',
  'messages',
  'chat-members',
  'reactions',
  'read-markers',
  'chat-status',
  'chat-outbox',
  'chat-failed',
  'friends',
  'friend-requests',
]);

type Saved = { userId: string; at: number; state: DehydratedState };

function keep(query: Query): boolean {
  const head = query.queryKey[0];
  return query.state.status === 'success' && typeof head === 'string' && KEPT.has(head);
}

export function trim(state: DehydratedState): DehydratedState {
  return {
    ...state,
    queries: state.queries.map((q) => {
      const data = q.state.data;
      if (q.queryKey[0] !== 'messages' || !Array.isArray(data)) return q;
      // Messages are sorted newest first (chat/model.ts upsertMessage).
      return { ...q, state: { ...q.state, data: data.slice(0, MESSAGES_KEPT) } };
    }),
  };
}

/** Puts the saved copy of this account back in the cache. Returns true if there was one. */
export function restoreQueryCache(userId: string, now = Date.now()): boolean {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw) as Saved;
    if (saved.userId !== userId || now - saved.at > MAX_AGE_MS) {
      localStorage.removeItem(KEY);
      return false;
    }
    hydrate(queryClient, saved.state);
    return true;
  } catch {
    localStorage.removeItem(KEY);
    return false;
  }
}

let stop: (() => void) | null = null;

/** Saves the kept queries of this account while it is signed in (throttled). */
export function persistQueryCache(userId: string): void {
  stop?.();
  let timer: ReturnType<typeof setTimeout> | null = null;
  const save = () => {
    timer = null;
    try {
      const state = trim(dehydrate(queryClient, { shouldDehydrateQuery: keep }));
      const saved: Saved = { userId, at: Date.now(), state };
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
      // Storage full or a value that cannot be saved: the app works as before, online.
    }
  };
  const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated' || event.action.type !== 'success') return;
    if (!timer) timer = setTimeout(save, SAVE_EVERY_MS);
  });
  stop = () => {
    unsubscribe();
    if (timer) clearTimeout(timer);
    stop = null;
  };
}

/** Sign-out or another account: nothing of the previous one stays on the phone. */
export function forgetQueryCache(): void {
  stop?.();
  localStorage.removeItem(KEY);
}
