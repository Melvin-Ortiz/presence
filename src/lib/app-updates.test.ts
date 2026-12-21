import {
  APPLY_AFTER_AWAY_MS,
  CHECK_EVERY_MS,
  describeRunning,
  ENTER_WINDOW_MS,
  shouldApplyOnEnter,
  shouldApplyOnReturn,
  shouldCheck,
} from './app-updates';

jest.mock('expo-updates', () => ({ isEnabled: false }));

describe('app updates', () => {
  it('checks at most every few hours', () => {
    expect(shouldCheck(null, 0)).toBe(true);
    expect(shouldCheck(0, CHECK_EVERY_MS - 1)).toBe(false);
    expect(shouldCheck(0, CHECK_EVERY_MS)).toBe(true);
  });

  it('describes the running version', () => {
    expect(describeRunning('2.0.0', null, true)).toBe('2.0.0 · versión instalada');
    expect(describeRunning('2.0.0', new Date(2026, 11, 8), false)).toMatch(
      /^2\.0\.0 · actualización del 8/,
    );
  });
});

describe('shouldApplyOnReturn', () => {
  it('applies a pending update only after a real absence', () => {
    expect(shouldApplyOnReturn(true, APPLY_AFTER_AWAY_MS)).toBe(true);
    expect(shouldApplyOnReturn(true, 5_000)).toBe(false);
    expect(shouldApplyOnReturn(false, APPLY_AFTER_AWAY_MS * 10)).toBe(false);
  });

  it('applies a quiet update by itself only right after entering the app', () => {
    expect(shouldApplyOnEnter(true, false, 2_000)).toBe(true);
    expect(shouldApplyOnEnter(true, false, ENTER_WINDOW_MS)).toBe(true);
    expect(shouldApplyOnEnter(true, false, ENTER_WINDOW_MS + 1)).toBe(false);
    expect(shouldApplyOnEnter(false, false, 0)).toBe(false);
  });

  it('never applies an update that asks first', () => {
    expect(shouldApplyOnEnter(true, true, 0)).toBe(false);
  });
});
