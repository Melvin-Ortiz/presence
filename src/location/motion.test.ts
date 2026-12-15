import type { RawLocation } from './batch';
import {
  isMoving,
  readMotion,
  saveMotion,
  shouldUploadNow,
  STILL,
  STILL_AFTER_MS,
  updateMotion,
} from './motion';

function fix(t: number, lat: number, speed: number | null = null, accuracy = 10): RawLocation {
  return {
    timestamp: t,
    coords: { latitude: lat, longitude: -70, accuracy, speed, heading: null },
  };
}

// ~111 m per 0.001 degree of latitude.
describe('motion', () => {
  it('is moving when the phone reports a walking or driving speed', () => {
    const s = updateMotion(STILL, [fix(1_000, 18.4, 12)]);
    expect(isMoving(s, 1_000)).toBe(true);
  });

  it('stays still with GPS jitter and no speed', () => {
    let s = updateMotion(STILL, [fix(0, 18.4, 0.3)]);
    s = updateMotion(s, [fix(10_000, 18.4001, 0.2)]); // ~11 m in 10 s
    expect(isMoving(s, 10_000)).toBe(false);
  });

  it('detects movement from distance when the phone gives no speed', () => {
    let s = updateMotion(STILL, [fix(0, 18.4)]);
    s = updateMotion(s, [fix(10_000, 18.401)]); // ~111 m in 10 s
    expect(isMoving(s, 10_000)).toBe(true);
  });

  it('ignores coarse cell-tower fixes', () => {
    let s = updateMotion(STILL, [fix(0, 18.4)]);
    s = updateMotion(s, [fix(10_000, 18.41, 30, 900)]);
    expect(isMoving(s, 10_000)).toBe(false);
  });

  it('goes back to still after a while without movement', () => {
    const s = updateMotion(STILL, [fix(0, 18.4, 10)]);
    expect(isMoving(s, STILL_AFTER_MS - 1)).toBe(true);
    expect(isMoving(s, STILL_AFTER_MS)).toBe(false);
  });

  it('sends at once while moving and every 30 s while still', () => {
    expect(shouldUploadNow(true, 1_000, 1_500)).toBe(true);
    expect(shouldUploadNow(false, 1_000, 20_000)).toBe(false);
    expect(shouldUploadNow(false, 1_000, 31_000)).toBe(true);
    expect(shouldUploadNow(false, 50_000, 1_000)).toBe(true); // clock went back
  });

  it('survives in storage between task runs', () => {
    const m = new Map<string, string>();
    const storage = {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
    };
    expect(readMotion(storage)).toEqual(STILL);
    const s = updateMotion(STILL, [fix(5, 18.4, 9)]);
    saveMotion(storage, s);
    expect(readMotion(storage)).toEqual(s);
    m.set('presence.motion.v1', '{bad');
    expect(readMotion(storage)).toEqual(STILL);
  });
});
