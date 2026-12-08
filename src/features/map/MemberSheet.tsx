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

import { levelForHeight, nearestSnap, sheetSnaps } from './presentation';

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
      // Level from the live snaps (not a render's copy), so a drag that ends after the sheet
      // was re-measured still maps to the right level instead of falling back to collapsed.
      runOnJS(onLevel)(levelForHeight(h, snapList.get()));
    },
  });

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: max - height.get() }] }));
  // The list sits right under the peek, so whatever the collapsed height leaves below it (the
  // system bar's inset) would show its first row: the person already shown in the peek card.
  // It fades in only as the sheet opens past the collapsed height.
  const listStyle = useAnimatedStyle(() => {
    const open = height.get() - snapList.get()[0];
    return { opacity: Math.min(1, Math.max(0, (open - 8) / 32)) };
  });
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
      <Animated.View
        style={[{ height: listViewport }, listStyle]}
        pointerEvents={level > 0 ? 'auto' : 'none'}
      >
        <ScrollView
          style={styles.flex}
          scrollEnabled={level > 0}
          onContentSizeChange={(_, h) => setListH(Math.round(h))}
          contentContainerStyle={styles.list}
        >
          {children}
        </ScrollView>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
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
