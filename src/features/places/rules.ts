// Pure rules for places (D35), tested without native modules.

export type Place = {
  id: string;
  circle_id: string;
  name: string;
  lat: number;
  lng: number;
  radius_m: number;
};

export type Side = 'in' | 'out';

/** Two notices for the same place closer than this are GPS bouncing at the edge: drop them. */
export const MIN_NOTICE_GAP_MS = 3 * 60_000;

export const MAX_PLACES = 20;
export const RADIUS_OPTIONS = [100, 200, 500] as const;

/**
 * What to do with an enter or exit event. The first event of a place only records the side:
 * when the watch starts, the phone reports where it already is, which is not an arrival.
 * Only a change of side, not too soon after the last notice, is announced.
 */
export function placeTransition(
  previous: { side: Side; noticeAt: number | null } | undefined,
  event: 'enter' | 'exit',
  now: number,
): { notify: boolean; side: Side; noticeAt: number | null } {
  const side: Side = event === 'enter' ? 'in' : 'out';
  if (!previous) return { notify: false, side, noticeAt: null };
  if (previous.side === side) return { notify: false, side, noticeAt: previous.noticeAt };
  const tooSoon = previous.noticeAt != null && now - previous.noticeAt < MIN_NOTICE_GAP_MS;
  if (tooSoon) return { notify: false, side, noticeAt: previous.noticeAt };
  return { notify: true, side, noticeAt: now };
}

/** "🏠 Llegué a Casa." / "🚶 Salí de Casa." */
export function placeText(name: string, side: Side): string {
  return side === 'in' ? `🏠 Llegué a ${name}.` : `🚶 Salí de ${name}.`;
}

/** Same places, same watch: only re-register the areas when something changed. */
export function placesKey(places: readonly Place[]): string {
  return places
    .map((p) => `${p.id}:${p.lat.toFixed(5)},${p.lng.toFixed(5)}:${p.radius_m}`)
    .sort()
    .join('|');
}
