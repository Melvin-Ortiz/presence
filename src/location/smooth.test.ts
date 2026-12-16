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
