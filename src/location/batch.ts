// Pure helpers to turn an expo-location batch into Supabase rows.

export type RawLocation = {
  timestamp: number;
  coords: {
    latitude: number;
    longitude: number;
    accuracy: number | null;
    speed: number | null;
    heading: number | null;
  };
};

export type HistoryRow = {
  user_id: string;
  lat: number;
  lng: number;
  accuracy_m: number | null;
  recorded_at: string;
};

export type LiveRow = HistoryRow & {
  speed_mps: number | null;
  heading: number | null;
  battery_level: number | null;
  is_charging: boolean | null;
  activity: string | null;
};

export type Battery = { level: number | null; charging: boolean | null };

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

/** Negative values mean "unknown" in the native APIs. */
function nonNegative(n: number | null | undefined): number | null {
  return n == null || !Number.isFinite(n) || n < 0 ? null : n;
}

export function toHistoryRow(userId: string, l: RawLocation): HistoryRow {
  return {
    user_id: userId,
    lat: l.coords.latitude,
    lng: l.coords.longitude,
    accuracy_m: nonNegative(l.coords.accuracy),
    recorded_at: new Date(l.timestamp).toISOString(),
  };
}

/**
 * Fixes worse than this come from cell towers, not GPS or Wi-Fi: they can be hundreds of meters
 * off and would move the person on the map. They are kept only when nothing better exists.
 */
export const MAX_GOOD_ACCURACY_M = 150;

/** True when the fix is precise enough to show (unknown accuracy counts as good). */
export function isPrecise(l: RawLocation): boolean {
  const a = l.coords.accuracy;
  return a == null || !Number.isFinite(a) || a < 0 || a <= MAX_GOOD_ACCURACY_M;
}

/**
 * The location to show live: the most recent precise fix of the batch, or the most recent fix
 * of any accuracy when none is precise (the server then keeps a recent precise one instead).
 */
export function pickBest<T extends RawLocation>(locations: readonly T[]): T | null {
  return pickLatest(locations.filter(isPrecise)) ?? pickLatest(locations);
}

/** Most recent valid location of a batch (batches are not guaranteed to be sorted). */
export function pickLatest<T extends RawLocation>(locations: readonly T[]): T | null {
  let latest: T | null = null;
  for (const l of locations) {
    if (valid(l) && (!latest || l.timestamp > latest.timestamp)) latest = l;
  }
  return latest;
}

export function toLiveRow(
  userId: string,
  l: RawLocation,
  battery: Battery,
  activity: string | null = null,
): LiveRow {
  const level = battery.level;
  return {
    ...toHistoryRow(userId, l),
    speed_mps: nonNegative(l.coords.speed),
    heading: nonNegative(l.coords.heading),
    battery_level: level == null || level < 0 || level > 1 ? null : level,
    is_charging: battery.charging,
    activity,
  };
}

/** Valid locations newer than `afterMs`, oldest first, without duplicate timestamps. */
export function newerThan<T extends RawLocation>(locations: readonly T[], afterMs: number): T[] {
  const seen = new Set<number>();
  return locations
    .filter((l) => valid(l) && l.timestamp > afterMs)
    .sort((a, b) => a.timestamp - b.timestamp)
    .filter((l) => (seen.has(l.timestamp) ? false : (seen.add(l.timestamp), true)));
}

/** Minimum gap between two stored history points (docs/04, D26). */
export const HISTORY_MIN_GAP_MS = 30_000;

/**
 * Live updates go out every few seconds, but the 7-day history only needs a point every
 * ~30 s: keeps the Free database small. `lastKept` is the timestamp of the last stored point.
 */
export function thinHistory<T extends RawLocation>(
  locations: readonly T[],
  lastKept: number | null,
  minGap = HISTORY_MIN_GAP_MS,
): T[] {
  // Coarse fixes stay out of the history: a trail jumping to a cell tower is worse than a gap.
  const sorted = locations
    .filter((l) => valid(l) && isPrecise(l))
    .sort((a, b) => a.timestamp - b.timestamp);
  const kept: T[] = [];
  let last = lastKept ?? -Infinity;
  for (const l of sorted) {
    if (l.timestamp - last >= minGap) {
      kept.push(l);
      last = l.timestamp;
    }
  }
  return kept;
}
