// Is the person on the move? Decides the task's pace (modes.ts) and when a fix goes out at once.
// Pure: state in, state out, so the background task can keep it in storage between runs.
import { isPrecise, type RawLocation } from './batch';

/** At or above this speed the person is moving: brisk walking, bicycle, car, bus. */
export const MOVING_SPEED_MPS = 1.5;

/** Back to the still pace after this long without movement (traffic lights, a bus stop). */
export const STILL_AFTER_MS = 120_000;

/** Two fixes this far apart mean movement even when the phone reports no speed. */
const MOVED_METERS = 40;

export type Fix = { lat: number; lng: number; t: number };

export type MotionState = {
  /** Last time movement was seen (ms), or null if never. */
  movingAt: number | null;
  /** Last precise fix seen, to measure movement when the phone gives no speed. */
  last: Fix | null;
};

export const STILL: MotionState = { movingAt: null, last: null };

function meters(a: Fix, b: Fix): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Folds a batch of fixes (any order) into the motion state. */
export function updateMotion(state: MotionState, locations: readonly RawLocation[]): MotionState {
  let { movingAt, last } = state;
  const sorted = locations
    .filter((l) => Number.isFinite(l.timestamp) && isPrecise(l))
    .sort((a, b) => a.timestamp - b.timestamp);
  for (const l of sorted) {
    const fix = { lat: l.coords.latitude, lng: l.coords.longitude, t: l.timestamp };
    if (last && fix.t <= last.t) continue;
    const speed = l.coords.speed;
    let moving = speed != null && Number.isFinite(speed) && speed >= MOVING_SPEED_MPS;
    if (!moving && last) {
      const d = meters(last, fix);
      const dt = (fix.t - last.t) / 1000;
      moving = d >= MOVED_METERS && dt > 0 && d / dt >= MOVING_SPEED_MPS;
    }
    if (moving) movingAt = Math.max(movingAt ?? 0, fix.t);
    last = fix;
  }
  return { movingAt, last };
}

/** Moving now: movement seen within STILL_AFTER_MS of `now`. */
export function isMoving(state: MotionState, now: number): boolean {
  return state.movingAt != null && now - state.movingAt < STILL_AFTER_MS;
}

/** While still, the live row is refreshed at most this often (the map only needs "here"). */
export const STILL_UPLOAD_EVERY_MS = 30_000;

/**
 * Whether queued fixes go out now. Moving: always, so watchers see every second. Still: only
 * every STILL_UPLOAD_EVERY_MS, which keeps the network and database quiet at home.
 */
export function shouldUploadNow(moving: boolean, lastUploadAt: number, now: number): boolean {
  return moving || now - lastUploadAt >= STILL_UPLOAD_EVERY_MS || now < lastUploadAt;
}

const KEY = 'presence.motion.v1';

export function readMotion(storage: Pick<Storage, 'getItem'>): MotionState {
  try {
    const parsed = JSON.parse(storage.getItem(KEY) ?? 'null') as MotionState | null;
    return parsed && typeof parsed === 'object' ? { ...STILL, ...parsed } : STILL;
  } catch {
    return STILL;
  }
}

export function saveMotion(storage: Pick<Storage, 'setItem'>, state: MotionState): void {
  storage.setItem(KEY, JSON.stringify(state));
}
