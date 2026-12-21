import {
  MAX_GOOD_ACCURACY_M,
  isPrecise,
  newerThan,
  pickBest,
  pickLatest,
  thinHistory,
  toHistoryRow,
  toLiveRow,
  type RawLocation,
} from './batch';

const loc = (timestamp: number, lat = 4.6, lng = -74.08, extra = {}): RawLocation => ({
  timestamp,
  coords: { latitude: lat, longitude: lng, accuracy: 12, speed: 1.5, heading: 90, ...extra },
});

describe('pickLatest', () => {
  it('picks the most recent location of an unsorted batch', () => {
    expect(pickLatest([loc(3000), loc(1000), loc(5000), loc(2000)])?.timestamp).toBe(5000);
  });
  it('ignores invalid points', () => {
    expect(pickLatest([loc(1000), loc(9000, 200, 0)])?.timestamp).toBe(1000);
    expect(pickLatest([loc(NaN)])).toBeNull();
    expect(pickLatest([])).toBeNull();
  });
});

describe('pickBest', () => {
  const acc = (t: number, accuracy: number | null) => loc(t, 4.6, -74.08, { accuracy });
  it('prefers the newest precise fix over a newer cell-tower fix', () => {
    expect(pickBest([acc(1000, 12), acc(2000, 500)])?.timestamp).toBe(1000);
  });
  it('falls back to the newest fix when none is precise', () => {
    expect(pickBest([acc(1000, 400), acc(2000, 500)])?.timestamp).toBe(2000);
    expect(pickBest([])).toBeNull();
  });
  it('treats unknown accuracy as precise', () => {
    expect(isPrecise(acc(1, null))).toBe(true);
    expect(isPrecise(acc(1, -1))).toBe(true);
    expect(isPrecise(acc(1, MAX_GOOD_ACCURACY_M))).toBe(true);
    expect(isPrecise(acc(1, MAX_GOOD_ACCURACY_M + 1))).toBe(false);
  });
});

describe('rows', () => {
  it('builds the live row with battery and unknown values as null', () => {
    const row = toLiveRow('u1', loc(Date.UTC(2026, 11, 7), 1, 2, { speed: -1, heading: -1 }), {
      level: 0.8,
      charging: false,
    });
    expect(row).toEqual({
      user_id: 'u1',
      lat: 1,
      lng: 2,
      accuracy_m: 12,
      recorded_at: '2026-12-07T00:00:00.000Z',
      speed_mps: null,
      heading: null,
      battery_level: 0.8,
      is_charging: false,
      activity: null,
    });
  });
  it('drops impossible battery levels', () => {
    expect(toLiveRow('u1', loc(1), { level: -1, charging: null }).battery_level).toBeNull();
  });
  it('builds history rows', () => {
    expect(toHistoryRow('u1', loc(0, 1, 2, { accuracy: null }))).toEqual({
      user_id: 'u1',
      lat: 1,
      lng: 2,
      accuracy_m: null,
      recorded_at: '1970-01-01T00:00:00.000Z',
    });
  });
});

describe('newerThan', () => {
  it('keeps newer points, sorted, without duplicates', () => {
    const out = newerThan([loc(3), loc(1), loc(2), loc(3), loc(5, 999)], 1);
    expect(out.map((l) => l.timestamp)).toEqual([2, 3]);
  });
});

describe('thinHistory', () => {
  // On the move: about 330 m every 30 s.
  const at = (t: number): RawLocation => ({
    timestamp: t,
    coords: { latitude: 1 + t / 1e7, longitude: 2, accuracy: 5, speed: null, heading: null },
  });
  const still = (t: number): RawLocation => ({ ...at(t), coords: { ...at(0).coords } });

  it('keeps one point every 30 s from a 5 s stream', () => {
    const stream = Array.from({ length: 13 }, (_, i) => at(i * 5_000)); // 0..60 s
    expect(thinHistory(stream, null).map((l) => l.timestamp)).toEqual([0, 30_000, 60_000]);
  });

  it('continues from the last stored point across batches', () => {
    expect(thinHistory([at(10_000), at(35_000)], 0).map((l) => l.timestamp)).toEqual([35_000]);
    expect(thinHistory([at(10_000)], 0)).toEqual([]);
  });

  it('leaves cell-tower fixes out of the history', () => {
    const coarse = { ...at(30_000), coords: { ...at(0).coords, accuracy: 500 } };
    expect(thinHistory([at(0), coarse, at(60_000)], null).map((l) => l.timestamp)).toEqual([
      0, 60_000,
    ]);
  });

  it('sorts first and drops invalid points', () => {
    const bad = { ...at(90_000), coords: { ...at(0).coords, latitude: 200 } };
    expect(thinHistory([at(60_000), bad, at(0)], null).map((l) => l.timestamp)).toEqual([
      0, 60_000,
    ]);
  });

  it('standing still keeps one point every 4 minutes', () => {
    const stream = Array.from({ length: 61 }, (_, i) => still(i * 10_000)); // 0..10 min
    expect(thinHistory(stream, null).map((l) => l.timestamp)).toEqual([0, 240_000, 480_000]);
  });

  it('a small move under 25 m does not count as moving', () => {
    const near = { ...still(30_000), coords: { ...at(0).coords, latitude: 1 + 0.0001 } }; // 11 m
    const far = { ...still(60_000), coords: { ...at(0).coords, latitude: 1 + 0.0005 } }; // 55 m
    expect(thinHistory([still(0), near, far], null).map((l) => l.timestamp)).toEqual([0, 60_000]);
  });

  it('continues from the last stored point and place across batches', () => {
    expect(thinHistory([still(60_000)], 0, [1, 2])).toEqual([]);
    expect(thinHistory([still(240_000)], 0, [1, 2]).map((l) => l.timestamp)).toEqual([240_000]);
  });
});
