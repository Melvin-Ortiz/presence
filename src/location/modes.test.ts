import { chosenMode, effectiveMode, modeOptions, saveChosenMode } from './modes';

describe('sharing modes', () => {
  it('paces Android by time so a person standing still keeps updating', () => {
    const n = modeOptions('normal', false, 'android');
    expect(n).toMatchObject({ accuracy: 'balanced', timeInterval: 60_000, distanceInterval: 0 });
    expect(modeOptions('normal', true).accuracy).toBe('high');
  });

  it('never waits for distance before handing over a background batch', () => {
    for (const mode of ['normal', 'saver'] as const)
      for (const os of ['android', 'ios'] as const)
        expect(modeOptions(mode, false, os).deferredUpdatesDistance).toBe(0);
  });

  it('keeps a short distance filter on iOS, which ignores timeInterval', () => {
    expect(modeOptions('normal', false, 'ios').distanceInterval).toBe(20);
    expect(modeOptions('saver', false, 'ios').distanceInterval).toBe(100);
  });

  it('saver mode samples far less often', () => {
    const saver = modeOptions('saver', false);
    expect(saver.accuracy).toBe('low');
    expect(saver.timeInterval).toBe(300_000);
    expect(saver.deferredUpdatesInterval).toBeGreaterThan(
      modeOptions('normal', false).deferredUpdatesInterval,
    );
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
