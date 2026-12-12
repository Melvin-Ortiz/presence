import { useEffect, useRef, useState } from 'react';

import { needsReroute, parseRoute, routeProfile, routeUrl, type Route } from './route';

type LatLng = { lat: number; lng: number };

const TIMEOUT_MS = 10_000;
/** How often to compare both positions with the route (cheap, no network unless needed). */
const TICK_MS = 2_000;

/**
 * Shortest route from me to the person I follow, redrawn when either of us leaves it.
 * `failed` means the routing server could not answer: the map then draws a straight line.
 */
export function useFollowRoute(
  from: LatLng | null,
  to: LatLng | null,
): { route: Route | null; failed: boolean } {
  const [route, setRoute] = useState<Route | null>(null);
  const [failed, setFailed] = useState(false);
  const routeRef = useRef<Route | null>(null);
  const lastAt = useRef(0);
  const ends = useRef<{ from: LatLng; to: LatLng } | null>(null);
  const active = !!from && !!to;

  useEffect(() => {
    ends.current = from && to ? { from, to } : null;
  });

  useEffect(() => {
    if (!active) return;
    let busy: AbortController | null = null;
    let alive = true;
    const check = () => {
      const e = ends.current;
      if (!e || busy) return;
      const now = Date.now();
      if (!needsReroute({ route: routeRef.current, ...e, lastAt: lastAt.current, now })) return;
      lastAt.current = now;
      const profile = routeProfile(e.from, e.to);
      const ctrl = new AbortController();
      busy = ctrl;
      const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
      fetch(routeUrl(e.from, e.to, profile), { signal: ctrl.signal })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (!alive) return;
          const next = parseRoute(json, profile);
          if (next) routeRef.current = next;
          setRoute(routeRef.current);
          setFailed(!next);
        })
        .catch(() => {
          if (alive) setFailed(true);
        })
        .finally(() => {
          clearTimeout(timer);
          busy = null;
        });
    };
    check();
    const tick = setInterval(check, TICK_MS);
    return () => {
      alive = false;
      clearInterval(tick);
      busy?.abort();
      // Start clean next time (a different person, or after they come back).
      routeRef.current = null;
      lastAt.current = 0;
      setRoute(null);
      setFailed(false);
    };
  }, [active]);

  return active ? { route, failed } : { route: null, failed: false };
}
