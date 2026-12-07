import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { nearestSnap, sheetSnaps } from './presentation';

const SPRING = { damping: 24, stiffness: 240, mass: 0.8 };

/**
 * Bottom panel of the map with up to three heights (collapsed, half, full), sized from its
 * own content. `level` is controlled by the map so other controls can open it; `height`
 * mirrors the visible height so the floating buttons can ride on top of it.
 */
export function MemberSheet({
  peek,
  children,
  level,
  onLevel,
  height,
}: {
  peek: ReactNode;
  children: ReactNode;
  level: number;
  onLevel: (level: number) => void;
  height: SharedValue<number>;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();
  const [peekH, setPeekH] = useState(0);
  const [listH, setListH] = useState(0);
  const { max, snaps } = useMemo(
    () =>
      sheetSnaps({
        screen,
        topInset: insets.top,
        bottomInset: insets.bottom,
        peek: peekH || 160,
        list: listH,
      }),
    [screen, insets.top, insets.bottom, peekH, listH],
  );
  const target = snaps[Math.min(level, snaps.length - 1)];
  const start = useSharedValue(0);
  const snapList = useSharedValue(snaps);

  useEffect(() => {
    snapList.set(snaps);
    height.set(height.get() === 0 ? target : withSpring(target, SPRING));
  }, [snaps, target, height, snapList]);

  const settle = (h: number) => {
    const i = snaps.indexOf(h);
    onLevel(i < 0 ? 0 : i);
  };

  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    onBegin: () => {
      'worklet';
      start.set(height.get());
    },
    onUpdate: (e) => {
      'worklet';
      const s = snapList.get();
      height.set(Math.min(s[s.length - 1], Math.max(s[0], start.get() - e.translationY)));
    },
    onDeactivate: (e) => {
      'worklet';
      const h = nearestSnap(height.get(), e.velocityY, snapList.get());
      height.set(withSpring(h, SPRING));
      runOnJS(haptics.tap)();
      runOnJS(settle)(h);
    },
  });

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: max - height.get() }] }));
  const listViewport = Math.max(0, max - (peekH || 160) - insets.bottom);
  const top = level >= snaps.length - 1;

  return (
    <Animated.View
      style={[
        styles.sheet,
        { height: max, backgroundColor: t.colors.elevated, paddingBottom: insets.bottom },
        t.shadows.lg,
        style,
      ]}
    >
      <GestureDetector gesture={pan}>
        <View onLayout={(e) => setPeekH(Math.round(e.nativeEvent.layout.height))}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={top ? 'Reducir el panel' : 'Ampliar el panel'}
            onPress={() => {
              haptics.tap();
              onLevel(top ? 0 : level + 1);
            }}
            style={styles.handleArea}
          >
            <View style={[styles.handle, { backgroundColor: t.colors.border }]} />
          </Pressable>
          {peek}
        </View>
      </GestureDetector>
      <ScrollView
        style={{ height: listViewport }}
        scrollEnabled={level > 0}
        onContentSizeChange={(_, h) => setListH(Math.round(h))}
        contentContainerStyle={styles.list}
      >
        {children}
      </ScrollView>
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
  handleArea: { alignItems: 'center', paddingTop: spacing.sm, paddingBottom: spacing.sm + 2 },
  handle: { width: 40, height: 5, borderRadius: 3 },
  list: { paddingBottom: spacing.md },
});
