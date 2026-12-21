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
  /** A fix just dropped as a GPS jump (dropGlitches). */
  dropped?: Fix | null;
};

export const STILL: MotionState = { movingAt: null, last: null, dropped: null };

function meters(a: Fix, b: Fix): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Faster than any car or bus on the road (~290 km/h): a fix this far off is a GPS glitch. */
export const MAX_PLAUSIBLE_MPS = 80;

/**
 * Drops a fix that would need an impossible speed from the last good one (a GPS jump to the
 * wrong block or city), so the marker never leaps and comes back. Only one in a row: if the
 * next fix agrees with the dropped one, the jump was real (or the last good fix was the bad
 * one) and both count again. Only within a minute of the last fix: after longer gaps (a
 * flight, phone off) any position is possible.
 */
export function dropGlitches<T extends RawLocation>(
  state: MotionState,
  locations: readonly T[],
): { kept: T[]; dropped: Fix | null } {
  let last = state.last;
  let dropped = state.dropped ?? null;
  const kept: T[] = [];
  for (const l of [...locations].sort((a, b) => a.timestamp - b.timestamp)) {
    const fix = { lat: l.coords.latitude, lng: l.coords.longitude, t: l.timestamp };
    const fast = (from: Fix | null) =>
      !!from &&
      fix.t > from.t &&
      fix.t - from.t < 60_000 &&
      meters(from, fix) / ((fix.t - from.t) / 1000) > MAX_PLAUSIBLE_MPS;
    if (isPrecise(l) && fast(last) && (!dropped || fast(dropped))) {
      dropped = fix;
      continue;
    }
    kept.push(l);
    if (isPrecise(l)) {
      last = fix;
      dropped = null;
    }
  }
  return { kept, dropped };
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
  return { ...state, movingAt, last };
}

/** Moving now: movement seen within STILL_AFTER_MS of `now`. */
export function isMoving(state: MotionState, now: number): boolean {
  return state.movingAt != null && now - state.movingAt < STILL_AFTER_MS;
}

/** Nobody watching, app open and standing still: the live row at most this often. */
export const UNWATCHED_UPLOAD_EVERY_MS = 15_000;

/**
 * Nobody watching but on the move: often enough that whoever opens the map next sees a smooth
 * line instead of jumps of a few hundred meters at highway speed (and learns it is watched).
 */
export const MOVING_UPLOAD_EVERY_MS = 5_000;

/** Standing still, the live row is refreshed at most this often (the map only needs "here"). */
export const STILL_UPLOAD_EVERY_MS = 60_000;

/**
 * Whether queued fixes go out now (docs/CAPACIDAD-Y-COSTOS.md). Every second only while
 * somebody is watching (a map open on my circle, a live link) and I move or have the app open:
 * that is when a second matters. Otherwise every 5 s on the move, every 15 s with the app open,
 * and every minute standing still. The fixes themselves keep their pace, so the history and the motion
 * detection do not change.
 */
export function shouldUploadNow(
  moving: boolean,
  open: boolean,
  watched: boolean,
  lastUploadAt: number,
  now: number,
): boolean {
  if (now < lastUploadAt) return true; // clock moved back
  const since = now - lastUploadAt;
  if (moving) return watched || since >= MOVING_UPLOAD_EVERY_MS;
  if (open) return watched || since >= UNWATCHED_UPLOAD_EVERY_MS;
  return since >= STILL_UPLOAD_EVERY_MS;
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
