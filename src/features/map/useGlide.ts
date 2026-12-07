import { useEffect, useRef, useState } from 'react';

import { easeOut, lerpPosition, shouldGlide } from './geo';

type LatLng = { lat: number; lng: number };

const GLIDE_MS = 900;

/**
 * Marker position that glides to each new fix instead of jumping, so movement reads as
 * continuous on the map. Big jumps (over 2 km) are applied at once.
 */
export function useGlide(target: LatLng): LatLng {
  const [shown, setShown] = useState(target);
  const shownRef = useRef(target);
  const { lat, lng } = target;

  useEffect(() => {
    const from = shownRef.current;
    const to = { lat, lng };
    if (!shouldGlide(from, to)) {
      shownRef.current = to;
      setShown(to);
      return;
    }
    let frame = 0;
    const start = Date.now();
    const step = () => {
      const t = (Date.now() - start) / GLIDE_MS;
      const next = lerpPosition(from, to, easeOut(t));
      shownRef.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [lat, lng]);

  return shown;
}
