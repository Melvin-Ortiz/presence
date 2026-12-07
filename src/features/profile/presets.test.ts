import {
  AVATAR_EMOJIS,
  normalizeStatus,
  STATUS_MAX,
  STATUS_PRESETS,
  validateStatus,
} from './presets';

describe('profile presets', () => {
  it('offers unique emojis that fit the database limit (16 chars)', () => {
    expect(new Set(AVATAR_EMOJIS).size).toBe(AVATAR_EMOJIS.length);
    for (const e of AVATAR_EMOJIS) expect(e.length).toBeLessThanOrEqual(16);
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
