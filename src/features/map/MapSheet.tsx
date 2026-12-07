import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const PEEK = 172; // handle + header + avatar row
const SPRING = { damping: 22, stiffness: 220, mass: 0.8 };

/**
 * Draggable bottom sheet over the map: collapsed it shows `peek` (avatars), dragged up or
 * tapped on the handle it shows `children` too (the member list). Snaps to either state.
 */
export function MapSheet({ peek, children }: { peek: ReactNode; children: ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();
  const full = Math.round(screen * 0.62);
  const peekHeight = PEEK + insets.bottom;
  const closedY = full - peekHeight;

  const y = useSharedValue(closedY);
  const start = useSharedValue(closedY);

  const snap = (open: boolean) => {
    'worklet';
    y.value = withSpring(open ? 0 : closedY, SPRING);
  };

  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    onBegin: () => {
      'worklet';
      start.value = y.value;
    },
    onUpdate: (e) => {
      'worklet';
      y.value = Math.min(closedY, Math.max(0, start.value + e.translationY));
    },
    onDeactivate: (e) => {
      'worklet';
      const open = e.velocityY < -400 || (e.velocityY < 400 && y.value < closedY / 2);
      snap(open);
      runOnJS(haptics.tap)();
    },
  });

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  return (
    <Animated.View
      style={[
        styles.sheet,
        { height: full, backgroundColor: t.colors.elevated, paddingBottom: insets.bottom },
        t.shadows.lg,
        style,
      ]}
    >
      <GestureDetector gesture={pan}>
        <View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mostrar u ocultar la lista de personas"
            onPress={() => {
              haptics.tap();
              snap(y.value > closedY / 2);
            }}
            style={styles.handleArea}
          >
            <View style={[styles.handle, { backgroundColor: t.colors.border }]} />
          </Pressable>
          {peek}
        </View>
      </GestureDetector>
      <View style={styles.body}>{children}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.md,
  },
  handleArea: { alignItems: 'center', paddingVertical: spacing.sm + 2 },
  handle: { width: 40, height: 5, borderRadius: 3 },
  body: { flex: 1 },
});
