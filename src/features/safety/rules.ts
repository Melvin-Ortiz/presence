// Pure rules for the automatic safety notices (D36), tested without native modules.
// The phone decides from its own fixes, so they work with the app closed while it shares.
import { distanceMeters } from '@/features/map/geo';

type LatLng = { lat: number; lng: number };
export type Fix = LatLng & { speed: number | null; accuracy: number | null; at: number };

// ---------------------------------------------------------------------------
// Still for a long time outside my places
// ---------------------------------------------------------------------------

/** Moving more than this from the anchor means "not still". */
export const STILL_RADIUS_M = 150;
/** Still this long, outside every saved place, alerts the circle once. */
export const STILL_ALERT_MS = 2 * 3_600_000;

export type StillState = { lat: number; lng: number; since: number; alerted: boolean } | null;

export function stillStep(
  state: StillState,
  fix: Fix,
  insideAPlace: boolean,
): { state: StillState; alert: boolean } {
  // A bad fix (over 100 m) says nothing about moving.
  if (fix.accuracy != null && fix.accuracy > 100) return { state, alert: false };
  if (!state || distanceMeters(state, fix) > STILL_RADIUS_M) {
    return { state: { lat: fix.lat, lng: fix.lng, since: fix.at, alerted: false }, alert: false };
  }
  if (state.alerted || insideAPlace || fix.at - state.since < STILL_ALERT_MS) {
    return { state, alert: false };
  }
  return { state: { ...state, alerted: true }, alert: true };
}

/** "⏸️ Llevo 2 h sin moverme de aquí." */
export function stillText(since: number, now: number): string {
  const h = Math.max(2, Math.floor((now - since) / 3_600_000));
  return `⏸️ Llevo ${h} h sin moverme de aquí.`;
}

// ---------------------------------------------------------------------------
// Possible crash: fast, then stopped almost at once, then still.
// GPS gives speed once per second while moving; a hard brake from 50 km/h takes ~2 s or
// more, a crash much less. Fall detection would need the motion sensors: not done.
// ---------------------------------------------------------------------------

/** Cruising at least this fast (≈ 45 km/h) on several fixes in a row. */
export const CRASH_FROM_MPS = 12.5;
/** …and then at most this slow (≈ 7 km/h)… */
export const CRASH_TO_MPS = 2;
/** …within this time: a deceleration no normal brake gives. */
export const CRASH_WITHIN_MS = 1_600;
/** Faster than this (≈ 20 km/h), with a recent fix: in a car, bus or motorbike. */
export const VEHICLE_MPS = 5.5;
/** No answer to "¿Estás bien?" in this time sends the SOS. */
export const CRASH_ANSWER_MS = 60_000;

export function looksLikeCrash(recent: readonly Fix[]): boolean {
  const good = recent.filter((f) => f.speed != null && (f.accuracy == null || f.accuracy <= 25));
  if (good.length < 4) return false;
  const last = good[good.length - 1];
  if (last.speed! > CRASH_TO_MPS) return false;
  const before = good.slice(0, -1);
  const fast = before.slice(-3);
  if (fast.length < 3 || fast.some((f) => f.speed! < CRASH_FROM_MPS)) return false;
  return last.at - fast[fast.length - 1].at <= CRASH_WITHIN_MS;
}

/**
 * After the question, driving on at speed means it was a hard brake or a GPS glitch, not a
 * crash: the question is withdrawn instead of sending an SOS to every circle.
 */
export function drivingOnAfterCrash(crashAt: number, fixes: readonly Fix[]): boolean {
  return fixes.some(
    (f) =>
      f.at > crashAt + 5_000 &&
      f.speed != null &&
      f.speed >= VEHICLE_MPS &&
      (f.accuracy == null || f.accuracy <= 25),
  );
}

// ---------------------------------------------------------------------------
// In a vehicle (shown to the circle)
// ---------------------------------------------------------------------------

export function inVehicle(
  l: { speed_mps: number | null; recorded_at: string } | null,
  now: number = Date.now(),
): boolean {
  if (!l || l.speed_mps == null) return false;
  return l.speed_mps >= VEHICLE_MPS && now - Date.parse(l.recorded_at) < 2 * 60_000;
}
