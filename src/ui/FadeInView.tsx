// Fade on mount with an animated opacity, not a Reanimated layout animation. On Android the
// `entering` layout animations can leave a view with a stale frame or offset (a gray block
// spilling under a button in Ayuda, a map notice drawn over the header), so content that
// appears inside a layout uses this instead: opacity never changes size or position.
import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

export function FadeInView({
  duration = 180,
  style,
  children,
  ...rest
}: Pick<
  ViewProps,
  | 'accessibilityRole'
  | 'accessibilityLiveRegion'
  | 'accessibilityLabel'
  | 'pointerEvents'
  | 'accessibilityElementsHidden'
  | 'importantForAccessibility'
> & {
  duration?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const reduced = useReducedMotion();
  const opacity = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    opacity.set(withTiming(1, { duration: reduced ? 0 : duration }));
  }, [opacity, duration, reduced]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View {...rest} style={[style, animated]}>
      {children}
    </Animated.View>
  );
}
