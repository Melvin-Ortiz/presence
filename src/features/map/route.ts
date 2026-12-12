// Live route while following someone on the map: the shortest path from me to them, redrawn
// as soon as either of us leaves it. Pure rules here (unit-tested in route.test.ts); the fetch
// and timing live in useFollowRoute.ts.
//
// Routing uses the free public OSRM servers of FOSSGIS (routing.openstreetmap.de), built on
// OpenStreetMap. No key and no account. Fair use: few requests, so reroutes are throttled.
import { distanceMeters } from './geo';

type LatLng = { lat: number; lng: number };
export type RouteProfile = 'foot' | 'car';
export type Route = {
  /** GeoJSON order: [lng, lat]. */
  coords: [number, number][];
  /** Meters along the route. */
  distance: number;
  /** Seconds, by the profile's speed. */
  duration: number;
  profile: RouteProfile;
};

const ROUTING_HOST = 'https://routing.openstreetmap.de';
/** Walking below this straight-line distance, driving above it. */
export const WALK_UNDER_M = 2_000;
/** Leaving the line by more than this (GPS noise is ~10–30 m) asks for a new route. */
export const OFF_ROUTE_M = 35;
/** Never ask the public server more often than this. */
export const MIN_REROUTE_MS = 8_000;
/** Even on route, refresh now and then so the time estimate stays honest. */
export const REFRESH_MS = 90_000;

export function routeProfile(from: LatLng, to: LatLng): RouteProfile {
  return distanceMeters(from, to) < WALK_UNDER_M ? 'foot' : 'car';
}

export function routeUrl(from: LatLng, to: LatLng, profile: RouteProfile): string {
  const fmt = (p: LatLng) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`;
  return (
    `${ROUTING_HOST}/routed-${profile}/route/v1/driving/${fmt(from)};${fmt(to)}` +
    '?overview=full&geometries=geojson&alternatives=false&steps=false'
  );
}

/** The first route of an OSRM answer, or null when there is none or it is malformed. */
export function parseRoute(json: unknown, profile: RouteProfile): Route | null {
  const body = json as {
    code?: string;
    routes?: { distance?: number; duration?: number; geometry?: { coordinates?: unknown } }[];
  } | null;
  if (body?.code !== 'Ok') return null;
  const r = body.routes?.[0];
  const coords = r?.geometry?.coordinates;
  if (!r || !Array.isArray(coords) || coords.length < 2) return null;
  const clean = coords.filter(
    (c): c is [number, number] =>
      Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1]),
  );
  if (clean.length < 2 || !Number.isFinite(r.distance) || !Number.isFinite(r.duration)) {
    return null;
  }
  return { coords: clean, distance: r.distance!, duration: r.duration!, profile };
}

/** Meters from a point to the nearest spot on a polyline ([lng, lat] pairs). */
export function distanceToLine(p: LatLng, coords: readonly [number, number][]): number {
  if (coords.length === 0) return Infinity;
  if (coords.length === 1) return distanceMeters(p, { lng: coords[0][0], lat: coords[0][1] });
  // Flat projection around the point: plenty for a few kilometers.
  const kx = 111_320 * Math.cos((p.lat * Math.PI) / 180);
  const ky = 110_540;
  let best = Infinity;
  for (let i = 1; i < coords.length; i++) {
    const ax = (coords[i - 1][0] - p.lng) * kx;
    const ay = (coords[i - 1][1] - p.lat) * ky;
    const bx = (coords[i][0] - p.lng) * kx;
    const by = (coords[i][1] - p.lat) * ky;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}

/** Ask for a new route? Yes with none yet, or when either end left it, but never too often. */
export function needsReroute(args: {
  route: Route | null;
  from: LatLng;
  to: LatLng;
  lastAt: number;
  now: number;
}): boolean {
  const { route, from, to, lastAt, now } = args;
  const elapsed = now - lastAt;
  if (elapsed < MIN_REROUTE_MS) return false;
  if (!route) return true;
  if (elapsed >= REFRESH_MS) return true;
  if (route.profile !== routeProfile(from, to)) return true;
  const last = route.coords[route.coords.length - 1];
  const end = { lng: last[0], lat: last[1] };
  return distanceToLine(from, route.coords) > OFF_ROUTE_M || distanceMeters(to, end) > OFF_ROUTE_M;
}

/** "3 min a pie", "1 h 5 min en auto". */
export function etaText(seconds: number, profile: RouteProfile): string {
  const min = Math.max(1, Math.round(seconds / 60));
  const time = min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`;
  return `${time.replace(' 0 min', '')} ${profile === 'foot' ? 'a pie' : 'en auto'}`;
}

/** Straight line to draw while there is no route (offline, or the server failed). */
export function straightLine(from: LatLng, to: LatLng): [number, number][] {
  return [
    [from.lng, from.lat],
    [to.lng, to.lat],
  ];
}
