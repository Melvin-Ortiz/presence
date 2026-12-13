import {
  backgroundFor,
  loadBackgrounds,
  parseBackground,
  saveBackgrounds,
  setBackground,
  type BackgroundPrefs,
} from './backgrounds';

function memory() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

describe('art backgrounds', () => {
  it('accepts known illustrated ids only', () => {
    expect(parseBackground({ kind: 'art', id: 'mapa' })).toEqual({ kind: 'art', id: 'mapa' });
    expect(parseBackground({ kind: 'art', id: 'nope' })).toBeNull();
  });
});

describe('chat backgrounds', () => {
  const empty: BackgroundPrefs = { global: null, perChat: {} };

  it('uses the chat’s own, then the one for all chats, then the default', () => {
    expect(backgroundFor(empty, 'a')).toEqual({ kind: 'default' });
    const all = setBackground(empty, null, { kind: 'solid', id: 'mint' });
    expect(backgroundFor(all, 'a')).toEqual({ kind: 'solid', id: 'mint' });
    const own = setBackground(all, 'a', { kind: 'gradient', id: 'dawn' });
    expect(backgroundFor(own, 'a')).toEqual({ kind: 'gradient', id: 'dawn' });
    expect(backgroundFor(own, 'b')).toEqual({ kind: 'solid', id: 'mint' });
    expect(backgroundFor(setBackground(own, 'a', null), 'a')).toEqual({
      kind: 'solid',
      id: 'mint',
    });
  });

  it('round-trips through storage and drops unknown values', () => {
    const s = memory();
    saveBackgrounds(
      setBackground(empty, 'a', { kind: 'photo', uri: 'data:image/jpeg;base64,AAAA' }),
      s,
    );
    expect(loadBackgrounds(s).perChat.a).toEqual({
      kind: 'photo',
      uri: 'data:image/jpeg;base64,AAAA',
    });
    s.setItem(
      'presence.chat-bg.v1',
      JSON.stringify({ global: { kind: 'solid', id: 'nope' }, perChat: { x: { kind: 'evil' } } }),
    );
    expect(loadBackgrounds(s)).toEqual(empty);
    s.setItem('presence.chat-bg.v1', '{not json');
    expect(loadBackgrounds(s)).toEqual(empty);
  });

  it('only accepts image URIs for photos', () => {
    expect(parseBackground({ kind: 'photo', uri: 'javascript:alert(1)' })).toBeNull();
    expect(parseBackground({ kind: 'animated', id: 'tide' })).toEqual({
      kind: 'animated',
      id: 'tide',
    });
  });
});
