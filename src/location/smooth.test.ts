import type { RawLocation } from './batch';
import { distanceMeters } from '@/features/map/geo';
import { readSmooth, saveSmooth, smoothFixes, type SmoothState } from './smooth';

function fix(
  t: number,
  lat: number,
  lng = -69.9,
  accuracy: number | null = 8,
  speed: number | null = null,
  heading: number | null = null,
): RawLocation {
  return { timestamp: t, coords: { latitude: lat, longitude: lng, accuracy, speed, heading } };
}

const at = (l: RawLocation) => ({ lat: l.coords.latitude, lng: l.coords.longitude });
const M = 1 / 111_320; // one meter of latitude, in degrees

function run(fixes: RawLocation[], state: SmoothState | null = null) {
  return smoothFixes(state, fixes);
}

describe('smoothFixes', () => {
  it('keeps a still person almost still despite GPS wander', () => {
    const base = 18.47;
    // ±12 m of wander every second for a minute, standing in one spot.
    const wander = Array.from({ length: 60 }, (_, i) =>
      fix(i * 1000, base + (i % 2 ? 12 : -12) * M, -69.9, 10, 0),
    );
    const { fixes } = run(wander);
    const last = fixes.slice(30);
    const spread = Math.max(...last.map((l) => distanceMeters(at(l), { lat: base, lng: -69.9 })));
    expect(spread).toBeLessThan(4);
  });

  it('barely moves for a rough Wi-Fi fix between good GPS fixes', () => {
    const good = Array.from({ length: 10 }, (_, i) => fix(i * 1000, 18.47, -69.9, 5, 0));
    const rough = fix(10_000, 18.47 + 70 * M, -69.9, 60, 0); // 70 m off, ±60 m
    const { fixes } = run([...good, rough]);
    const shown = fixes[fixes.length - 1];
    expect(distanceMeters(at(shown), { lat: 18.47, lng: -69.9 })).toBeLessThan(5);
  });

  it('ignores a cell-tower fix while the position is recent', () => {
    const { fixes } = run([fix(0, 18.47, -69.9, 5), fix(1000, 18.48, -69.9, 900)]);
    expect(fixes).toHaveLength(1);
  });

  it('keeps up with a car using its speed and heading', () => {
    // 25 m/s heading north, a fix every second with ±5 m accuracy.
    const drive = Array.from({ length: 20 }, (_, i) =>
      fix(i * 1000, 18.47 + i * 25 * M, -69.9, 5, 25, 0),
    );
    const { fixes } = run(drive);
    const last = fixes[fixes.length - 1];
    expect(distanceMeters(at(last), at(drive[drive.length - 1]))).toBeLessThan(3);
  });

  it('follows a walker whose phone reports no speed', () => {
    const walk = Array.from({ length: 30 }, (_, i) =>
      fix(i * 1000, 18.47 + i * 1.4 * M, -69.9, 5, null),
    );
    const { fixes } = run(walk);
    const last = fixes[fixes.length - 1];
    expect(distanceMeters(at(last), at(walk[walk.length - 1]))).toBeLessThan(6);
  });

  it('never goes back in time and drops fixes older than the state', () => {
    const first = run([fix(5000, 18.47)]);
    const { fixes } = run([fix(4000, 18.5), fix(5000, 18.5)], first.state);
    expect(fixes).toHaveLength(0);
  });

  it('starts over after a long silence', () => {
    const first = run([fix(0, 18.47)]);
    const { fixes } = run([fix(120_000, 18.6)], first.state);
    expect(fixes[0].coords.latitude).toBe(18.6);
  });

  it('reports the smoothed accuracy', () => {
    const { fixes } = run(Array.from({ length: 10 }, (_, i) => fix(i * 1000, 18.47, -69.9, 10, 0)));
    expect(fixes[9].coords.accuracy).toBeLessThan(10);
  });

  it('round-trips through storage and clears', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    const state = { lat: 18.47, lng: -69.9, t: 1, variance: 25 };
    saveSmooth(storage, state);
    expect(readSmooth(storage)).toEqual(state);
    saveSmooth(storage, null);
    expect(readSmooth(storage)).toBeNull();
    store.set('presence.smooth.v1', '{bad');
    expect(readSmooth(storage)).toBeNull();
  });
});

describe('standing still indoors', () => {
  // Wi-Fi fixes around the same building, ±30 m, wandering within their ±30 m.
  const wander = [0, 20, -15, 25, -25, 10, -20, 15, 5, -10];
  const fixes = wander.map((dy, i) =>
    fix(i * 1000, 18.47 + dy * M, -69.9 + (i % 2 ? 1 : -1) * 8 * M, 30, null),
  );

  it('keeps the pin in one place', () => {
    const out = run(fixes).fixes;
    const first = at(out[0]);
    for (const f of out) {
      expect(distanceMeters(first, at(f))).toBeLessThan(1);
    }
  });

  it('keeps showing an honest circle instead of a sure point', () => {
    const out = run(fixes).fixes;
    expect(out[out.length - 1].coords.accuracy).toBeGreaterThanOrEqual(24);
  });

  it('moves to a clearly better fix', () => {
    const better = fix(11_000, 18.47 + 18 * M, -69.9, 5, null);
    const out = run([...fixes, better]).fixes;
    const last = out[out.length - 1];
    expect(distanceMeters({ lat: 18.47 + 18 * M, lng: -69.9 }, at(last))).toBeLessThan(6);
  });

  it('follows a fix far outside the circle', () => {
    const away = fix(11_000, 18.47 + 120 * M, -69.9, 30, null);
    const out = run([...fixes, away]).fixes;
    const last = out[out.length - 1];
    expect(distanceMeters({ lat: 18.47, lng: -69.9 }, at(last))).toBeGreaterThan(40);
  });
});
