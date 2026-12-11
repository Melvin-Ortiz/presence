import {
  DAY_MS,
  gapAfterShows,
  MAX_SHOWS,
  markSetupDone,
  markSetupNever,
  markSetupShown,
  readSetupState,
  shouldShowSetupPrompt,
  type SetupState,
} from './setup-prompt';

function memory() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

const T0 = 1_800_000_000_000;
const fresh: SetupState = { status: 'pending', shown: 0, lastShownAt: null };

describe('ntfy setup prompt', () => {
  it('shows right away the first time', () => {
    expect(shouldShowSetupPrompt(fresh, T0)).toBe(true);
  });

  it('never shows twice in the same day', () => {
    const s = memory();
    markSetupShown('a', T0, s);
    const st = readSetupState('a', s);
    expect(st).toEqual({ status: 'pending', shown: 1, lastShownAt: T0 });
    expect(shouldShowSetupPrompt(st, T0 + 60_000)).toBe(false);
    expect(shouldShowSetupPrompt(st, T0 + DAY_MS - 1)).toBe(false);
    expect(shouldShowSetupPrompt(st, T0 + DAY_MS)).toBe(true);
  });

  it('spaces the reminders further apart and never closer than a day', () => {
    expect(gapAfterShows(1)).toBe(DAY_MS);
    expect(gapAfterShows(2)).toBe(3 * DAY_MS);
    expect(gapAfterShows(3)).toBe(7 * DAY_MS);
    for (let n = 0; n < 10; n++) expect(gapAfterShows(n)).toBeGreaterThanOrEqual(DAY_MS);
  });

  it('stops after the cap', () => {
    const st: SetupState = { status: 'pending', shown: MAX_SHOWS, lastShownAt: T0 };
    expect(shouldShowSetupPrompt(st, T0 + 365 * DAY_MS)).toBe(false);
  });

  it('stops once done or declined', () => {
    const s = memory();
    markSetupDone('a', s);
    expect(shouldShowSetupPrompt(readSetupState('a', s), T0)).toBe(false);
    markSetupNever('b', s);
    expect(shouldShowSetupPrompt(readSetupState('b', s), T0)).toBe(false);
  });

  it('keeps the count when marked done, and each account apart', () => {
    const s = memory();
    markSetupShown('a', T0, s);
    markSetupDone('a', s);
    expect(readSetupState('a', s)).toEqual({ status: 'done', shown: 1, lastShownAt: T0 });
    expect(readSetupState('b', s)).toEqual(fresh);
  });

  it('is not early after the clock is set back', () => {
    const st: SetupState = { status: 'pending', shown: 1, lastShownAt: T0 };
    expect(shouldShowSetupPrompt(st, T0 - DAY_MS)).toBe(false);
  });

  it('ignores corrupt or missing storage', () => {
    const s = memory();
    s.setItem('presence.ntfy-setup.v1.a', 'not json');
    expect(readSetupState('a', s)).toEqual(fresh);
    s.setItem('presence.ntfy-setup.v1.a', JSON.stringify({ status: 'x', shown: -4 }));
    expect(readSetupState('a', s)).toEqual(fresh);
    expect(readSetupState('a', null)).toEqual(fresh);
    expect(() => markSetupShown('a', T0, null)).not.toThrow();
  });
});
