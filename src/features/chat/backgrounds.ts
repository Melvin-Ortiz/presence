// Chat backgrounds: one for all chats and, optionally, one per chat. Personal and per phone,
// so they live in localStorage (expo-sqlite), like pinned chats. A photo from the phone is
// kept as a compressed data URI so it survives cache cleanup without a file-system module.
import { useCallback, useState } from 'react';

export type ChatBackground =
  | { kind: 'default' }
  | { kind: 'solid'; id: string }
  | { kind: 'gradient'; id: string }
  | { kind: 'animated'; id: string }
  | { kind: 'art'; id: string }
  | { kind: 'photo'; uri: string };

type Pair = { light: string; dark: string };
type Stops = {
  light: readonly [string, string, ...string[]];
  dark: readonly [string, string, ...string[]];
};

/** Soft tints: bubbles and day labels keep their contrast on top of them. */
export const SOLIDS: { id: string; name: string; color: Pair }[] = [
  { id: 'cloud', name: 'Nube', color: { light: '#EEF0F6', dark: '#0B1020' } },
  { id: 'sand', name: 'Arena', color: { light: '#F3EDE2', dark: '#1A1611' } },
  { id: 'mint', name: 'Menta', color: { light: '#E3F2EC', dark: '#0C1A15' } },
  { id: 'sky', name: 'Cielo', color: { light: '#E2EEF9', dark: '#0B1624' } },
  { id: 'lilac', name: 'Lila', color: { light: '#ECE6F7', dark: '#151026' } },
  { id: 'blush', name: 'Rubor', color: { light: '#F7E6EA', dark: '#22111A' } },
  { id: 'stone', name: 'Piedra', color: { light: '#E7E7EA', dark: '#141416' } },
  { id: 'night', name: 'Noche', color: { light: '#D9DEEA', dark: '#05070D' } },
];

export const GRADIENTS: { id: string; name: string; stops: Stops }[] = [
  {
    id: 'dawn',
    name: 'Amanecer',
    stops: { light: ['#FDEBD8', '#F3D9F0'], dark: ['#2A1720', '#191233'] },
  },
  {
    id: 'lagoon',
    name: 'Laguna',
    stops: { light: ['#D8F1EE', '#DCE6FA'], dark: ['#0C2624', '#0E1733'] },
  },
  {
    id: 'aurora',
    name: 'Aurora',
    stops: { light: ['#E0F5E6', '#E4E0FA'], dark: ['#0E2618', '#1A1238'] },
  },
  {
    id: 'peach',
    name: 'Durazno',
    stops: { light: ['#FFE9DC', '#FFF6E5'], dark: ['#2B1910', '#231C0E'] },
  },
  {
    id: 'ocean',
    name: 'Océano',
    stops: { light: ['#DCEBFA', '#E8F6FB'], dark: ['#0A1A33', '#0B2430'] },
  },
  {
    id: 'dusk',
    name: 'Ocaso',
    stops: { light: ['#E9E2F7', '#F8E3E3'], dark: ['#1B1433', '#2A1218'] },
  },
];

/** Slowly drifting gradients: three colors that cross-fade over about 12 s. */
export const ANIMATED: { id: string; name: string; stops: Stops }[] = [
  {
    id: 'northern',
    name: 'Boreal',
    stops: { light: ['#DFF5EA', '#E1E6FB', '#F1E2F7'], dark: ['#0B2219', '#101736', '#22112B'] },
  },
  {
    id: 'sunset',
    name: 'Atardecer',
    stops: { light: ['#FFE6D6', '#F9DDE9', '#E7E0FA'], dark: ['#2A160D', '#2A1222', '#171236'] },
  },
  {
    id: 'tide',
    name: 'Marea',
    stops: { light: ['#D9EEF9', '#DDF4EE', '#E6E9FA'], dark: ['#0A1C2E', '#0B241F', '#121733'] },
  },
];

/** Illustrated wallpapers (assets/images/chat-backgrounds); the files live in background-art.ts. */
export const ARTS: { id: string; name: string }[] = [
  { id: 'mapa', name: 'Mapa' },
  { id: 'lugares', name: 'Lugares' },
  { id: 'ondas', name: 'Ondas' },
  { id: 'constelacion', name: 'Constelación' },
];

export type BackgroundPrefs = {
  global: ChatBackground | null;
  perChat: Record<string, ChatBackground>;
};

const KEY = 'presence.chat-bg.v1';
const EMPTY: BackgroundPrefs = { global: null, perChat: {} };

type KeyValue = Pick<Storage, 'getItem' | 'setItem'>;

function storage(): KeyValue | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

/** Only known ids and photo data URIs are accepted; anything else falls back to default. */
export function parseBackground(v: unknown): ChatBackground | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const id = typeof o.id === 'string' ? o.id : '';
  switch (o.kind) {
    case 'default':
      return { kind: 'default' };
    case 'solid':
      return SOLIDS.some((s) => s.id === id) ? { kind: 'solid', id } : null;
    case 'gradient':
      return GRADIENTS.some((g) => g.id === id) ? { kind: 'gradient', id } : null;
    case 'animated':
      return ANIMATED.some((a) => a.id === id) ? { kind: 'animated', id } : null;
    case 'art':
      return ARTS.some((a) => a.id === id) ? { kind: 'art', id } : null;
    case 'photo':
      return typeof o.uri === 'string' && /^(data:image\/|file:|content:|https:)/.test(o.uri)
        ? { kind: 'photo', uri: o.uri }
        : null;
    default:
      return null;
  }
}

export function loadBackgrounds(s: KeyValue | null = storage()): BackgroundPrefs {
  try {
    const raw = JSON.parse(s?.getItem(KEY) ?? 'null') as Partial<BackgroundPrefs> | null;
    const perChat: Record<string, ChatBackground> = {};
    for (const [id, bg] of Object.entries(raw?.perChat ?? {})) {
      const parsed = parseBackground(bg);
      if (parsed) perChat[id] = parsed;
    }
    return { global: parseBackground(raw?.global), perChat };
  } catch {
    return EMPTY;
  }
}

export function saveBackgrounds(p: BackgroundPrefs, s: KeyValue | null = storage()): void {
  try {
    s?.setItem(KEY, JSON.stringify(p));
  } catch {
    // A full store keeps the previous choice; nothing else depends on it.
  }
}

/** A chat's own background wins, then the one for all chats, then the theme's. */
export function backgroundFor(p: BackgroundPrefs, chatId: string | undefined): ChatBackground {
  return (chatId ? p.perChat[chatId] : undefined) ?? p.global ?? { kind: 'default' };
}

/** chatId null sets the background for every chat without its own. */
export function setBackground(
  p: BackgroundPrefs,
  chatId: string | null,
  bg: ChatBackground | null,
): BackgroundPrefs {
  if (chatId === null) return { ...p, global: bg };
  const perChat = { ...p.perChat };
  if (bg) perChat[chatId] = bg;
  else delete perChat[chatId];
  return { ...p, perChat };
}

export function sameBackground(a: ChatBackground, b: ChatBackground): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'photo' && b.kind === 'photo') return a.uri === b.uri;
  if ('id' in a && 'id' in b) return a.id === b.id;
  return true;
}

/** Shared state for the chat screen and the picker: one read, written through on change. */
export function useChatBackgrounds() {
  const [prefs, setPrefs] = useState<BackgroundPrefs>(() => loadBackgrounds());
  const update = useCallback((chatId: string | null, bg: ChatBackground | null) => {
    setPrefs((old) => {
      const next = setBackground(old, chatId, bg);
      saveBackgrounds(next);
      return next;
    });
  }, []);
  const reload = useCallback(() => setPrefs(loadBackgrounds()), []);
  return { prefs, update, reload };
}
