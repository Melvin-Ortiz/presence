import {
  AVATAR_PACK,
  AVATAR_CATEGORIES,
  avatarCategory,
  avatarLabel,
  normalizeStatus,
  STATUS_MAX,
  STATUS_PRESETS,
  validateStatus,
} from './presets';

describe('profile presets', () => {
  it('offers unique emojis that fit the database limit (16 chars)', () => {
    const emojis = AVATAR_PACK.map((a) => a.emoji);
    expect(new Set(emojis).size).toBe(emojis.length);
    // The database accepts up to 16 characters.
    for (const e of emojis) expect([...e].length).toBeLessThanOrEqual(16);
    for (const c of AVATAR_CATEGORIES) {
      expect(AVATAR_PACK.some((a) => a.category === c.id)).toBe(true);
    }
    expect(avatarCategory('🧑‍🚀')).toBe('people');
    expect(avatarCategory(null)).toBe('animals');
    expect(avatarLabel('🦊')).toBe('Zorro');
  });

  it('preset statuses are valid', () => {
    for (const p of STATUS_PRESETS) expect(validateStatus(`${p.emoji} ${p.text}`)).toBeNull();
  });

  it('normalizes blank statuses to null and collapses spaces', () => {
    expect(normalizeStatus('   ')).toBeNull();
    expect(normalizeStatus(null)).toBeNull();
    expect(normalizeStatus('  En   casa ')).toBe('En casa');
  });

  it('rejects statuses over the limit', () => {
    expect(validateStatus('x'.repeat(STATUS_MAX))).toBeNull();
    expect(validateStatus('x'.repeat(STATUS_MAX + 1))).toMatch(/hasta 60/);
  });
});
