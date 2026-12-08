// Open/close progress for overlays (menus, sheets). Mounts at once when opened, plays the exit
// when closed and unmounts only after it ends, so nothing vanishes abruptly. Reduced motion
// skips the animation.
import { useEffect, useState } from 'react';
import {
  Easing,
  runOnJS,
  type SharedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

export function useOverlayTransition(
  visible: boolean,
  openMs: number,
  closeMs: number,
): { mounted: boolean; progress: SharedValue<number> } {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);

  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (visible) {
      progress.set(
        withTiming(1, { duration: reduced ? 0 : openMs, easing: Easing.out(Easing.cubic) }),
      );
    } else if (mounted) {
      progress.set(
        withTiming(
          0,
          { duration: reduced ? 0 : closeMs, easing: Easing.in(Easing.quad) },
          (done) => {
            if (done) runOnJS(setMounted)(false);
          },
        ),
      );
    }
  }, [visible, mounted, reduced, openMs, closeMs, progress]);

  return { mounted, progress };
}
