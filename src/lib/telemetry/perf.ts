// Real-user speed: time to the first useful screen and per-screen load times.
import { useEffect, useRef } from 'react';

import type { EventName, EventProps } from './catalog';
import { track } from './index';

// Set when this module is first imported (from the root layout, before the first render).
const jsStart = Date.now();
let appReadyReported = false;

/** Call when the first useful screen has data (the map, or the sign-in form). */
export function markAppReady() {
  if (appReadyReported) return;
  appReadyReported = true;
  const ms = Date.now() - jsStart;
  // Ignore absurd values (the app opened in the background, a debugger pause).
  if (ms > 0 && ms < 60_000) track('perf_app_start', { ms, cold: true });
}

/** Reports once how long a screen took from mount until `ready` (its data on screen). */
export function useScreenLoad(screen: string, ready: boolean) {
  const mounted = useRef(0);
  const done = useRef(false);
  useEffect(() => {
    mounted.current = Date.now();
  }, []);
  useEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    const ms = Date.now() - mounted.current;
    if (ms >= 0 && ms < 60_000) track('perf_screen_load', { screen, ms });
  }, [ready, screen]);
}

/** Tracks an event once per mount, when `ready` turns true (e.g. a screen's data arrived). */
export function useTrackOnce<N extends EventName>(
  name: N,
  props: EventProps<N> | undefined,
  ready: boolean,
) {
  const done = useRef(false);
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });
  useEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    track(name, latest.current);
  }, [ready, name]);
}
