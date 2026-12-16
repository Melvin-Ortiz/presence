// Pure geometry helpers for the interactive map (docs/10-plan-v2.md, bloque 5).
import type { MapMember } from './model';

type LatLng = { lat: number; lng: number };

const EARTH_RADIUS_M = 6_371_000;

/** Great-circle distance in meters (haversine). */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** "a 40 m", "a 850 m", "a 1,2 km", "a 37 km" (Spanish decimal comma). */
export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return '';
  if (meters < 50) return 'aquí cerca';
  if (meters < 1000) return `a ${Math.round(meters / 10) * 10} m`;
  const km = meters / 1000;
  return km < 10 ? `a ${km.toFixed(1).replace('.', ',')} km` : `a ${Math.round(km)} km`;
}

/** Linear interpolation between two positions, t in 0..1 (clamped). */
export function lerpPosition(from: LatLng, to: LatLng, t: number): LatLng {
  const k = Math.max(0, Math.min(1, t));
  return { lat: from.lat + (to.lat - from.lat) * k, lng: from.lng + (to.lng - from.lng) * k };
}

/**
 * How long a marker takes to reach a new fix: about the gap since the previous one, so it is
 * still moving when the next fix arrives (no stop-and-go). Clamped: the first fix or a long
 * silence gets a short glide, and a marker never lags more than a few seconds behind.
 */
export function glideDuration(gapMs: number | null): number {
  if (gapMs == null || !Number.isFinite(gapMs) || gapMs <= 0) return 600;
  if (gapMs > 5_000) return 600;
  return Math.max(300, Math.min(gapMs * 1.05, 3_000));
}

/** Large jumps (new trip, bad fix) are not animated: the marker just moves. */
export function shouldGlide(from: LatLng, to: LatLng, maxMeters = 2_000): boolean {
  const d = distanceMeters(from, to);
  return d > 0.5 && d <= maxMeters;
}

/** Tray order: me first, then people with a location by distance to me, then the rest by name. */
export function trayOrder(members: readonly MapMember[], myId: string): MapMember[] {
  const me = members.find((m) => m.user_id === myId);
  const origin = me?.location ?? null;
  const rank = (m: MapMember) =>
    m.location && origin ? distanceMeters(origin, m.location) : m.location ? 1e12 : 1e13;
  return [...members].sort((a, b) => {
    if (a.user_id === myId) return -1;
    if (b.user_id === myId) return 1;
    const d = rank(a) - rank(b);
    return d !== 0 ? d : a.display_name.localeCompare(b.display_name, 'es');
  });
}

/** Small badge on the marker by speed: walking is the default and shows nothing. */
export function movementIcon(speedMps: number | null | undefined): 'bicycle' | 'car' | null {
  if (speedMps == null || !Number.isFinite(speedMps)) return null;
  if (speedMps >= 7) return 'car'; // > ~25 km/h
  if (speedMps >= 2.5) return 'bicycle'; // > ~9 km/h
  return null;
}

/** Local midnight of `now`: "Tu recorrido de hoy" starts there. */
export function startOfToday(now: Date = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Total length in meters of a trail of [lng, lat] points. */
export function trailMeters(coords: readonly (readonly [number, number])[]): number {
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    const [lng1, lat1] = coords[i - 1];
    const [lng2, lat2] = coords[i];
    total += distanceMeters({ lat: lat1, lng: lng1 }, { lat: lat2, lng: lng2 });
  }
  return total;
}

/** "850 m", "3,2 km", "37 km" (Spanish decimal comma). */
export function formatKm(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return '0 m';
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
  const km = meters / 1000;
  return km < 10 ? `${km.toFixed(1).replace('.', ',')} km` : `${Math.round(km)} km`;
}
