import { prefKey, readPref, routeFromUrl, shouldRegister, writePref } from './push-model';

function memory() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe('push preference', () => {
  it('starts on auto and remembers on and off per account', () => {
    const s = memory();
    expect(readPref('a', s)).toBe('auto');
    writePref('a', 'off', s);
    writePref('b', 'on', s);
    expect(readPref('a', s)).toBe('off');
    expect(readPref('b', s)).toBe('on');
    expect(readPref('c', s)).toBe('auto');
    expect(prefKey('a')).not.toBe(prefKey('b'));
  });

  it('ignores a corrupt value', () => {
    const s = memory();
    s.setItem(prefKey('a'), 'maybe');
    expect(readPref('a', s)).toBe('auto');
  });

  it('works without storage', () => {
    expect(readPref('a', null)).toBe('auto');
    expect(() => writePref('a', 'on', null)).not.toThrow();
  });
});

describe('when to register this phone', () => {
  it('never asks for permission by itself', () => {
    expect(shouldRegister('auto', 'granted')).toBe(true);
    expect(shouldRegister('auto', 'undetermined')).toBe(false);
    expect(shouldRegister('auto', 'denied')).toBe(false);
  });

  it('respects the switch', () => {
    expect(shouldRegister('off', 'granted')).toBe(false);
    expect(shouldRegister('on', 'granted')).toBe(true);
    expect(shouldRegister('on', 'denied')).toBe(false);
  });
});

describe('notification links', () => {
  it('turns app links into routes', () => {
    expect(routeFromUrl('presence://chats/abc-123')).toBe('/chats/abc-123');
    expect(routeFromUrl('presence://chats/requests')).toBe('/chats/requests');
    expect(routeFromUrl('presence://friends')).toBe('/friends');
    expect(routeFromUrl('presence://settings/notices')).toBe('/settings/notices');
  });

  it('ignores anything else', () => {
    expect(routeFromUrl('https://evil.example/x')).toBeNull();
    expect(routeFromUrl('presence://')).toBeNull();
    expect(routeFromUrl('presence://chats/../../x?y=1')).toBeNull();
    expect(routeFromUrl(undefined)).toBeNull();
    expect(routeFromUrl(42)).toBeNull();
  });
});
