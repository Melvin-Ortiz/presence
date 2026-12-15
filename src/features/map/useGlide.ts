import { useEffect, useRef, useState } from 'react';

import { glideDuration, lerpPosition, shouldGlide } from './geo';

type LatLng = { lat: number; lng: number };

/** Glide length for a fix arriving now; `lastAt` remembers when the previous one arrived. */
export function glideForFixNow(lastAt: { current: number | null }): number {
  const now = Date.now();
  const gap = lastAt.current == null ? null : now - lastAt.current;
  lastAt.current = now;
  return glideDuration(gap);
}

/**
 * Marker position that glides to each new fix instead of jumping. The glide lasts about as long
 * as the gap between fixes and runs at constant speed, so a person on the move slides along
 * without stopping between updates. Big jumps (over 2 km) are applied at once.
 */
export function useGlide(target: LatLng): LatLng {
  const [shown, setShown] = useState(target);
  const shownRef = useRef(target);
  const lastFixAt = useRef<number | null>(null);
  const { lat, lng } = target;

  useEffect(() => {
    const from = shownRef.current;
    const to = { lat, lng };
    const now = Date.now();
    const gap = lastFixAt.current == null ? null : now - lastFixAt.current;
    lastFixAt.current = now;
    if (!shouldGlide(from, to)) {
      shownRef.current = to;
      setShown(to);
      return;
    }
    const duration = glideDuration(gap);
    let frame = 0;
    const step = () => {
      const t = (Date.now() - now) / duration;
      const next = lerpPosition(from, to, t);
      shownRef.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [lat, lng]);

  return shown;
}
