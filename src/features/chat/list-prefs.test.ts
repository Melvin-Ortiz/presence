import {
  arrangeChats,
  loadPrefs,
  MAX_PINNED,
  savePrefs,
  toggleArchive,
  togglePin,
} from './list-prefs';

function memory() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

const empty = { pinned: [], archived: [] };

describe('chat list prefs', () => {
  it('round-trips through storage and survives garbage', () => {
    const s = memory();
    expect(loadPrefs(s)).toEqual(empty);
    savePrefs({ pinned: ['a'], archived: ['b'] }, s);
    expect(loadPrefs(s)).toEqual({ pinned: ['a'], archived: ['b'] });
    s.setItem('presence.chat-list.v1', '{not json');
    expect(loadPrefs(s)).toEqual(empty);
    s.setItem('presence.chat-list.v1', JSON.stringify({ pinned: [1, 'x'], archived: 'y' }));
    expect(loadPrefs(s)).toEqual({ pinned: ['x'], archived: [] });
  });

  it('pins newest first, unpins, un-archives and respects the limit', () => {
    let p = togglePin({ pinned: [], archived: ['a'] }, 'a')!;
    expect(p).toEqual({ pinned: ['a'], archived: [] });
    p = togglePin(p, 'b')!;
    expect(p.pinned).toEqual(['b', 'a']);
    expect(togglePin(p, 'a')!.pinned).toEqual(['b']);
    const full = { pinned: Array.from({ length: MAX_PINNED }, (_, i) => `p${i}`), archived: [] };
    expect(togglePin(full, 'new')).toBeNull();
  });

  it('archiving unpins and toggles back', () => {
    const p = toggleArchive({ pinned: ['a'], archived: [] }, 'a');
    expect(p).toEqual({ pinned: [], archived: ['a'] });
    expect(toggleArchive(p, 'a')).toEqual(empty);
  });

  it('arranges pinned in pin order, recent and archived without overlap', () => {
    const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
    const r = arrangeChats(list, { pinned: ['c', 'gone', 'a'], archived: ['d'] });
    expect(r.pinned.map((c) => c.id)).toEqual(['c', 'a']);
    expect(r.recent.map((c) => c.id)).toEqual(['b']);
    expect(r.archived.map((c) => c.id)).toEqual(['d']);
  });
});
