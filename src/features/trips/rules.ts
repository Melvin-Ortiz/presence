// Pure rules for "Voy en camino" and meeting points (D36), tested without native modules.
import { distanceMeters } from '@/features/map/geo';

type LatLng = { lat: number; lng: number };

export type Destination = { name: string; lat: number; lng: number };

/** Closer than this (or than the fix's accuracy, up to 150 m) counts as arrived. */
export const ARRIVED_M = 100;
/** The estimate is refreshed at most this often (the routing server is free and shared). */
export const ETA_EVERY_MS = 60_000;
/** A trip nobody ends stops by itself. */
export const TRIP_MAX_MS = 6 * 3_600_000;
/** How long a meeting point lasts. */
export const MEETING_POINT_MS = 12 * 3_600_000;

export function isArrived(at: LatLng & { accuracy_m?: number | null }, dest: LatLng): boolean {
  const slack = Math.min(150, Math.max(ARRIVED_M, at.accuracy_m ?? 0));
  return distanceMeters(at, dest) <= slack;
}

/**
 * Seconds to arrive without a route: straight line × 1.3 (streets are not straight), at the
 * current speed when moving, else at a city driving pace (25 km/h) or walking (5 km/h) by distance.
 */
export function roughEtaSeconds(from: LatLng, to: LatLng, speedMps: number | null): number {
  const meters = distanceMeters(from, to) * 1.3;
  const pace = speedMps != null && speedMps >= 1.5 ? speedMps : meters < 2_000 ? 5 / 3.6 : 25 / 3.6;
  return Math.round(meters / pace);
}

/** "8:05 a. m." in the phone's time. */
export function clock(at: Date): string {
  const h = at.getHours();
  return `${h % 12 || 12}:${String(at.getMinutes()).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

/** "llega en 12 min (9:40 a. m.)", "llega en 1 h 5 min (…)", or "llegando" when under a minute. */
export function etaText(eta: string | null, now: Date = new Date()): string | null {
  if (!eta) return null;
  const at = new Date(eta);
  const min = Math.round((at.getTime() - now.getTime()) / 60_000);
  if (!Number.isFinite(min)) return null;
  if (min <= 0) return 'llegando';
  const span =
    min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`;
  return `llega en ${span} (${clock(at)})`;
}

/** The chat line when the trip starts. */
export function tripStartText(dest: string, eta: string | null, now: Date = new Date()): string {
  const when = etaText(eta, now);
  return `🚗 Voy en camino a ${dest}.${when && when !== 'llegando' ? ` ${when.replace('llega', 'Llego')}.` : ''}`;
}

export function tripArrivedText(dest: string): string {
  return `🏁 Llegué a ${dest}.`;
}
