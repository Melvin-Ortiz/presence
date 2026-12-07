import {
  readHapticsEnabled,
  readThemePreference,
  saveHapticsEnabled,
  saveThemePreference,
} from './preferences';

function memory() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

describe('display preferences', () => {
  it('theme defaults to system and remembers the choice', () => {
    const s = memory();
    expect(readThemePreference(s)).toBe('system');
    saveThemePreference('dark', s);
    expect(readThemePreference(s)).toBe('dark');
    s.setItem('presence.theme.v1', 'purple');
    expect(readThemePreference(s)).toBe('system');
  });

  it('haptics are on unless turned off', () => {
    const s = memory();
    expect(readHapticsEnabled(s)).toBe(true);
    saveHapticsEnabled(false, s);
    expect(readHapticsEnabled(s)).toBe(false);
    saveHapticsEnabled(true, s);
    expect(readHapticsEnabled(s)).toBe(true);
  });

  it('works without storage', () => {
    expect(readThemePreference(null)).toBe('system');
    expect(readHapticsEnabled(null)).toBe(true);
  });
});
