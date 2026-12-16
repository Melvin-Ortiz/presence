// Smooths the raw GPS fixes before they are shown or sent. Each fix is weighed by its reported
// accuracy against where the person should be by now (a small Kalman filter in meters):
// - Standing still, the few meters of GPS wander no longer move the marker around.
// - A rough fix (Wi-Fi or cell, tens of meters off) barely pulls the position, so it does not
//   jump onto the next block or off the road.
// - On the move, the position is carried forward with the reported speed and heading, so it
//   keeps up with a car instead of lagging behind it.
// Pure: state in, state out, so the background task can keep it in storage between runs.
import { MAX_GOOD_ACCURACY_M, type RawLocation } from './batch';

export type SmoothState = {
  lat: number;
  lng: number;
  /** Time of the last fix folded in (ms). */
  t: number;
  /** Uncertainty of the smoothed position, as a variance in square meters. */
  variance: number;
};

/** After this long without a fix the old position says nothing: start over from the next one. */
export const RESET_AFTER_MS = 60_000;

/** No phone is better than this; also keeps the math away from a zero variance. */
const FLOOR_ACCURACY_M = 3;

/** Accuracy assumed when the phone does not report one. */
const UNKNOWN_ACCURACY_M = 30;

/** Below this speed (m/s) the phone's heading is noise and the position is not carried forward. */
const PREDICT_FROM_MPS = 1;

const M_PER_DEG_LAT = 111_320;

function accuracyOf(l: RawLocation): number {
  const a = l.coords.accuracy;
  if (a == null || !Number.isFinite(a) || a < 0) return UNKNOWN_ACCURACY_M;
  return Math.max(FLOOR_ACCURACY_M, a);
}

function speedOf(l: RawLocation): number | null {
  const s = l.coords.speed;
  return s == null || !Number.isFinite(s) || s < 0 ? null : s;
}

function headingOf(l: RawLocation): number | null {
  const h = l.coords.heading;
  return h == null || !Number.isFinite(h) || h < 0 ? null : h;
}

/**
 * How far (m/s) the real position may drift from the prediction. Small when still, so the
 * wander is smoothed out; larger at speed, where turns and braking change things quickly.
 */
function processNoise(speed: number | null): number {
  if (speed == null) return 2;
  return 1 + 0.3 * speed;
}

function valid(l: RawLocation): boolean {
  const { latitude, longitude } = l.coords;
  return (
    Number.isFinite(l.timestamp) &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
  );
}

function start(l: RawLocation): SmoothState {
  const a = accuracyOf(l);
  return { lat: l.coords.latitude, lng: l.coords.longitude, t: l.timestamp, variance: a * a };
}

/** Folds one fix (newer than the state) into the state. */
export function step(state: SmoothState | null, l: RawLocation): SmoothState {
  if (!state || l.timestamp - state.t > RESET_AFTER_MS) return start(l);
  const dt = Math.max(0, (l.timestamp - state.t) / 1000);
  const mPerDegLng = M_PER_DEG_LAT * Math.max(0.01, Math.cos((state.lat * Math.PI) / 180));

  // Predict: carry the position forward along the reported heading while on the move.
  let { lat, lng } = state;
  const speed = speedOf(l);
  const heading = headingOf(l);
  if (speed != null && speed >= PREDICT_FROM_MPS && heading != null && dt > 0) {
    const rad = (heading * Math.PI) / 180;
    lat += (Math.cos(rad) * speed * dt) / M_PER_DEG_LAT;
    lng += (Math.sin(rad) * speed * dt) / mPerDegLng;
  }
  const q = processNoise(speed);
  const prior = state.variance + q * q * Math.max(dt, 0.1);

  // Update: move toward the fix by how much it is trusted compared to the prediction.
  const a = accuracyOf(l);
  const gain = prior / (prior + a * a);
  return {
    lat: lat + (l.coords.latitude - lat) * gain,
    lng: lng + (l.coords.longitude - lng) * gain,
    t: l.timestamp,
    variance: (1 - gain) * prior,
  };
}

/**
 * Smooths a batch (any order). Returns one smoothed copy per fix that is newer than the state,
 * oldest first, with the smoothed position and its accuracy. Fixes older than the state are
 * dropped: they would move the marker back in time. A coarse fix (cell towers, over
 * MAX_GOOD_ACCURACY_M) is ignored while the position is recent; it is used only to start over.
 */
export function smoothFixes<T extends RawLocation>(
  state: SmoothState | null,
  locations: readonly T[],
): { fixes: T[]; state: SmoothState | null } {
  let current = state;
  const fixes: T[] = [];
  const sorted = locations.filter(valid).sort((a, b) => a.timestamp - b.timestamp);
  for (const l of sorted) {
    if (current && l.timestamp <= current.t) continue;
    const recent = current != null && l.timestamp - current.t <= RESET_AFTER_MS;
    if (recent && accuracyOf(l) > MAX_GOOD_ACCURACY_M) continue;
    current = step(current, l);
    fixes.push({
      ...l,
      coords: {
        ...l.coords,
        latitude: current.lat,
        longitude: current.lng,
        accuracy: Math.round(Math.sqrt(current.variance) * 10) / 10,
      },
    });
  }
  return { fixes, state: current };
}

const KEY = 'presence.smooth.v1';

export function readSmooth(storage: Pick<Storage, 'getItem'>): SmoothState | null {
  try {
    const parsed = JSON.parse(storage.getItem(KEY) ?? 'null') as SmoothState | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const ok = [parsed.lat, parsed.lng, parsed.t, parsed.variance].every(Number.isFinite);
    return ok ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSmooth(
  storage: Pick<Storage, 'setItem' | 'removeItem'>,
  state: SmoothState | null,
): void {
  if (state) storage.setItem(KEY, JSON.stringify(state));
  else storage.removeItem(KEY);
}
