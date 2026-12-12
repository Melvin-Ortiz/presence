import { EMOJI_SECTIONS, loadRecent, pushRecent, RECENT_MAX, saveRecent } from './emojis';

function memory() {
  const data: Record<string, string> = {};
  return {
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
  };
}

describe('EMOJI_SECTIONS', () => {
  it('has titled sections with an icon taken from their own emojis', () => {
    expect(EMOJI_SECTIONS.length).toBeGreaterThanOrEqual(8);
    for (const s of EMOJI_SECTIONS) {
      expect(s.title.length).toBeGreaterThan(0);
      expect(s.emojis).toContain(s.icon);
    }
  });

  it('never repeats an emoji inside a section', () => {
    for (const s of EMOJI_SECTIONS) expect(new Set(s.emojis).size).toBe(s.emojis.length);
  });

  it('holds only emoji (no stray letters or digits)', () => {
    for (const s of EMOJI_SECTIONS) {
      for (const e of s.emojis) expect(e).toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});

describe('recents', () => {
  it('puts the latest first without repeating', () => {
    expect(pushRecent(['😀', '👍'], '👍')).toEqual(['👍', '😀']);
    expect(pushRecent([], '❤️')).toEqual(['❤️']);
  });

  it('keeps at most RECENT_MAX', () => {
    const many = EMOJI_SECTIONS[0].emojis.slice(0, RECENT_MAX);
    expect(pushRecent(many, '🐶')).toHaveLength(RECENT_MAX);
  });

  it('round-trips through storage and drops junk', () => {
    const s = memory();
    saveRecent(['😀', '🔥'], s);
    expect(loadRecent(s)).toEqual(['😀', '🔥']);
    s.setItem('presence.emoji-recent.v1', JSON.stringify(['😀', 'hola', 3]));
    expect(loadRecent(s)).toEqual(['😀']);
    s.setItem('presence.emoji-recent.v1', '{nope');
    expect(loadRecent(s)).toEqual([]);
    expect(loadRecent(null)).toEqual([]);
  });
});
