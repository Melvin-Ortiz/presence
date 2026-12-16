// Which side of each place the phone was last on (D35). Kept on the phone: the geofencing task
// runs without the app and must decide quickly whether a crossing is news.
import type { Side } from './rules';

const STATE_KEY = 'presence.places_state.v1';

export type PlaceState = Record<string, { side: Side; noticeAt: number | null }>;

export function readPlaceState(): PlaceState {
  try {
    const parsed = JSON.parse(localStorage.getItem(STATE_KEY) ?? '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function writePlaceState(state: PlaceState): void {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

/** A place saved where I stand: I am inside, so the first exit is already news. */
export function markInside(placeId: string): void {
  writePlaceState({ ...readPlaceState(), [placeId]: { side: 'in', noticeAt: null } });
}

export function forgetPlaceState(): void {
  localStorage.removeItem(STATE_KEY);
}
