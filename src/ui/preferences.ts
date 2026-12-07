// Device-only display preferences (docs/10-plan-v2.md, bloque 6). Stored in expo-sqlite's
// localStorage, installed by src/lib/supabase.ts before any screen renders.
export type ThemePreference = 'system' | 'light' | 'dark';

type KeyValue = Pick<Storage, 'getItem' | 'setItem'>;

const THEME_KEY = 'presence.theme.v1';
const HAPTICS_KEY = 'presence.haptics.v1';

function store(): KeyValue | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

export function readThemePreference(s: KeyValue | null = store()): ThemePreference {
  const v = s?.getItem(THEME_KEY);
  return v === 'light' || v === 'dark' ? v : 'system';
}

export function saveThemePreference(p: ThemePreference, s: KeyValue | null = store()): void {
  s?.setItem(THEME_KEY, p);
}

export function readHapticsEnabled(s: KeyValue | null = store()): boolean {
  return s?.getItem(HAPTICS_KEY) !== 'off';
}

export function saveHapticsEnabled(on: boolean, s: KeyValue | null = store()): void {
  s?.setItem(HAPTICS_KEY, on ? 'on' : 'off');
}
