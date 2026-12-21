import type { RawLocation } from './batch';
import {
  dropGlitches,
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

  it('sends every second while watched, every 5 s moving, 15 s open, a minute still', () => {
    // moving or open, watched: at once
    expect(shouldUploadNow(true, false, true, 1_000, 1_500)).toBe(true);
    expect(shouldUploadNow(false, true, true, 1_000, 1_500)).toBe(true);
    // nobody watching: every 5 s on the move, every 15 s with the app open
    expect(shouldUploadNow(true, false, false, 1_000, 4_000)).toBe(false);
    expect(shouldUploadNow(true, false, false, 1_000, 7_000)).toBe(true);
    expect(shouldUploadNow(false, true, false, 1_000, 10_000)).toBe(false);
    expect(shouldUploadNow(false, true, false, 1_000, 16_000)).toBe(true);
    // still with the app closed, watched or not: every minute
    expect(shouldUploadNow(false, false, true, 1_000, 31_000)).toBe(false);
    expect(shouldUploadNow(false, false, false, 1_000, 61_000)).toBe(true);
    expect(shouldUploadNow(false, false, false, 50_000, 1_000)).toBe(true); // clock went back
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

  it('drops a GPS jump that would need an impossible speed', () => {
    const s = updateMotion(STILL, [fix(0, 18.4)]);
    const jump = fix(2_000, 18.5); // ~11 km in 2 s
    const next = fix(3_000, 18.4001);
    expect(dropGlitches(s, [jump, next]).kept).toEqual([next]);
  });

  it('trusts a jump when the next fix agrees with it', () => {
    const s = updateMotion(STILL, [fix(0, 18.4)]);
    const first = dropGlitches(s, [fix(2_000, 18.5)]);
    expect(first.kept).toEqual([]);
    const again = fix(3_000, 18.5001);
    expect(dropGlitches({ ...s, dropped: first.dropped }, [again]).kept).toEqual([again]);
  });

  it('accepts any position after a long gap', () => {
    const s = updateMotion(STILL, [fix(0, 18.4)]);
    const far = fix(3_600_000, 19.4);
    expect(dropGlitches(s, [far]).kept).toEqual([far]);
  });
});
