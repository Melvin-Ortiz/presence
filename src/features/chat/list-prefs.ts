// Pinned and archived chats. Personal and per phone, so they live in localStorage
// (expo-sqlite), not in the database.
import { useCallback, useState } from 'react';

import type { ConversationRow } from './model';

const KEY = 'presence.chat-list.v1';
export const MAX_PINNED = 3;

export type ChatPrefs = { pinned: string[]; archived: string[] };

type KeyValue = Pick<Storage, 'getItem' | 'setItem'>;

function storage(): KeyValue | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

export function loadPrefs(s: KeyValue | null = storage()): ChatPrefs {
  try {
    const raw = JSON.parse(s?.getItem(KEY) ?? 'null') as Partial<ChatPrefs> | null;
    const ids = (v: unknown) =>
      Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
    return { pinned: ids(raw?.pinned), archived: ids(raw?.archived) };
  } catch {
    return { pinned: [], archived: [] };
  }
}

export function savePrefs(p: ChatPrefs, s: KeyValue | null = storage()): void {
  s?.setItem(KEY, JSON.stringify(p));
}

/** Pins go first (newest pin on top); pinning un-archives. Null when the pin limit is hit. */
export function togglePin(p: ChatPrefs, id: string): ChatPrefs | null {
  if (p.pinned.includes(id)) return { ...p, pinned: p.pinned.filter((x) => x !== id) };
  if (p.pinned.length >= MAX_PINNED) return null;
  return { pinned: [id, ...p.pinned], archived: p.archived.filter((x) => x !== id) };
}

/** Archiving unpins. */
export function toggleArchive(p: ChatPrefs, id: string): ChatPrefs {
  if (p.archived.includes(id)) return { ...p, archived: p.archived.filter((x) => x !== id) };
  return { pinned: p.pinned.filter((x) => x !== id), archived: [id, ...p.archived] };
}

export type ArrangedChats<T> = { pinned: T[]; recent: T[]; archived: T[] };

/**
 * Splits an already filtered, newest-first list. An archived chat that receives a new
 * unread message stays archived but still counts in the archived badge.
 */
export function arrangeChats<T extends Pick<ConversationRow, 'id'>>(
  list: readonly T[],
  p: ChatPrefs,
): ArrangedChats<T> {
  const pinned = p.pinned
    .map((id) => list.find((c) => c.id === id))
    .filter((c): c is T => !!c && !p.archived.includes(c.id));
  const recent = list.filter((c) => !p.pinned.includes(c.id) && !p.archived.includes(c.id));
  const archived = list.filter((c) => p.archived.includes(c.id));
  return { pinned, recent, archived };
}

export function useChatPrefs() {
  const [prefs, setPrefs] = useState<ChatPrefs>(() => loadPrefs());
  const update = useCallback((next: ChatPrefs) => {
    savePrefs(next);
    setPrefs(next);
  }, []);
  return [prefs, update] as const;
}
