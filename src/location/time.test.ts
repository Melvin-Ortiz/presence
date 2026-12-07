import { formatAgo, isStale } from './time';

const now = new Date('2026-12-07T12:00:00Z');
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();

describe('formatAgo', () => {
  it.each([
    [10_000, 'hace un momento'],
    [5 * 60_000, 'hace 5 min'],
    [59 * 60_000, 'hace 59 min'],
    [2 * 3_600_000, 'hace 2 h'],
    [26 * 3_600_000, 'hace 1 día'],
    [3 * 86_400_000, 'hace 3 días'],
    [-60_000, 'hace un momento'], // clock skew: never "in the future"
  ])('%d ms → %s', (ms, text) => {
    expect(formatAgo(ago(ms), now)).toBe(text);
  });
  it('handles missing locations', () => {
    expect(formatAgo(null, now)).toBe('sin ubicación');
  });
});

describe('isStale', () => {
  it('is stale after 15 minutes', () => {
    expect(isStale(ago(14 * 60_000), now)).toBe(false);
    expect(isStale(ago(16 * 60_000), now)).toBe(true);
    expect(isStale(undefined, now)).toBe(true);
  });
});
