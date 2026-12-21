import { nextStaleAlarmAt, STALE_ALARM_GAP_MS, STALE_ALARM_SECONDS } from './stale-alarm';

jest.mock('expo-notifications', () => ({}));

function memory() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

const HOUR = STALE_ALARM_SECONDS * 1000;

describe('stale location warning', () => {
  it('fires an hour after the last upload when it has not shown lately', () => {
    expect(nextStaleAlarmAt(memory(), 1_000)).toBe(1_000 + HOUR);
  });

  it('waits a day after it has shown before it can show again', () => {
    const s = memory();
    s.setItem('presence.stale_alarm_due.v1', String(HOUR));
    // The due time passed without an upload: it was shown at HOUR.
    expect(nextStaleAlarmAt(s, 2 * HOUR)).toBe(HOUR + STALE_ALARM_GAP_MS);
    // Uploads keep coming within the day: still a day after the one shown.
    expect(nextStaleAlarmAt(s, 5 * HOUR)).toBe(HOUR + STALE_ALARM_GAP_MS);
    // A day later the usual hour applies again.
    const later = HOUR + STALE_ALARM_GAP_MS + HOUR;
    expect(nextStaleAlarmAt(s, later)).toBe(later + HOUR);
  });

  it('does not count a warning that an upload moved before it fired', () => {
    const s = memory();
    s.setItem('presence.stale_alarm_due.v1', String(10 * HOUR));
    expect(nextStaleAlarmAt(s, 2 * HOUR)).toBe(3 * HOUR);
  });
});
