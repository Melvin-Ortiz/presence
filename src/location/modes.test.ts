import { chosenMode, effectiveMode, modeOptions, saveChosenMode } from './modes';

describe('sharing modes', () => {
  it('paces Android by time so a person standing still keeps updating', () => {
    const bg = modeOptions('normal', false, 'android');
    expect(bg).toMatchObject({ accuracy: 'balanced', timeInterval: 15_000, distanceInterval: 0 });
    expect(bg.deferredUpdatesInterval).toBe(30_000);
  });

  it('is near real time with the map open: a fix every 5 s, delivered at once', () => {
    expect(modeOptions('normal', true, 'android')).toEqual({
      accuracy: 'high',
      distanceInterval: 0,
      timeInterval: 5_000,
      deferredUpdatesInterval: 0,
      deferredUpdatesDistance: 0,
    });
    expect(modeOptions('normal', true, 'ios').distanceInterval).toBe(5);
  });

  it('never waits for distance before handing over a batch', () => {
    for (const mode of ['normal', 'saver'] as const)
      for (const os of ['android', 'ios'] as const)
        for (const open of [true, false])
          expect(modeOptions(mode, open, os).deferredUpdatesDistance).toBe(0);
  });

  it('keeps a short distance filter on iOS, which ignores timeInterval', () => {
    expect(modeOptions('normal', false, 'ios').distanceInterval).toBe(10);
    expect(modeOptions('saver', false, 'ios').distanceInterval).toBe(50);
  });

  it('saver mode samples far less often', () => {
    const saver = modeOptions('saver', false);
    expect(saver.accuracy).toBe('balanced');
    expect(saver.timeInterval).toBe(120_000);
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
