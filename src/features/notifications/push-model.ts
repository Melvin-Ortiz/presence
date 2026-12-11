// Pure rules for direct push on Android (docs/PUSH-ANDROID.md). No native modules here, so it
// is unit-tested without mocks.
export type PushPref = 'auto' | 'on' | 'off';

type KeyValue = Pick<Storage, 'getItem' | 'setItem'>;

// One per account on this phone: someone else who signs in here starts from "auto".
export function prefKey(userId: string): string {
  return `presence.push.v1.${userId}`;
}

function defaultStore(): KeyValue | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

export function readPref(userId: string, s: KeyValue | null = defaultStore()): PushPref {
  const raw = s?.getItem(prefKey(userId));
  return raw === 'on' || raw === 'off' ? raw : 'auto';
}

export function writePref(userId: string, pref: PushPref, s: KeyValue | null = defaultStore()) {
  s?.setItem(prefKey(userId), pref);
}

/**
 * Register this phone when the person did not turn it off and the system already allows
 * notifications ("auto" never asks for permission by itself; the switch does).
 */
export function shouldRegister(pref: PushPref, permission: 'granted' | 'denied' | 'undetermined') {
  if (pref === 'off') return false;
  return permission === 'granted';
}

const APP_LINK = /^presence:\/\/(.+)$/;

/** "presence://chats/abc" becomes "/chats/abc". Anything else is ignored. */
export function routeFromUrl(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const m = APP_LINK.exec(url);
  if (!m) return null;
  const path = `/${m[1].replace(/^\/+/, '')}`;
  // Only simple app paths: letters, digits, dash, underscore and slashes.
  return /^\/[\w\-/]*$/.test(path) ? path : null;
}
