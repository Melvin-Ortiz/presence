import { chosenMode, effectiveMode, modeOptions, saveChosenMode } from './modes';

describe('sharing modes', () => {
  it('uses ~1 min / 50 m normally and high accuracy only with the map open', () => {
    expect(modeOptions('normal', false)).toMatchObject({
      accuracy: 'balanced',
      timeInterval: 60_000,
      distanceInterval: 50,
    });
    expect(modeOptions('normal', true).accuracy).toBe('high');
  });

  it('saver mode samples far less often', () => {
    const saver = modeOptions('saver', false);
    expect(saver.accuracy).toBe('low');
    expect(saver.timeInterval).toBe(300_000);
    expect(saver.distanceInterval).toBeGreaterThan(modeOptions('normal', false).distanceInterval);
  });

  it('turns saver on by itself with low battery, unless charging', () => {
    expect(effectiveMode('normal', { level: 0.1, charging: false })).toBe('saver');
    expect(effectiveMode('normal', { level: 0.1, charging: true })).toBe('normal');
    expect(effectiveMode('normal', { level: 0.5, charging: false })).toBe('normal');
    expect(effectiveMode('normal', { level: null, charging: null })).toBe('normal');
    expect(effectiveMode('saver', { level: 1, charging: true })).toBe('saver');
  });

  it('remembers the chosen mode', () => {
    const m = new Map<string, string>();
    const s = {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
    };
    expect(chosenMode(s)).toBe('normal');
    saveChosenMode('saver', s);
    expect(chosenMode(s)).toBe('saver');
  });
});
