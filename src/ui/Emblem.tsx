// Solid emblems for "done" and "step" screens. Flat shapes with a real structure; no rings,
// ripples or glow around them (the map markers are the only place with live pulses).
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { Icon, type IconName } from './components';
import { radius } from './theme';
import { useTheme } from './ThemeProvider';

/**
 * A received request: a sheet with a gradient header and lines of text, and a green seal with a
 * check that overlaps its lower corner. Decorative: the screen's title says what happened.
 */
export function TicketEmblem() {
  const t = useTheme();
  const reduced = useReducedMotion();
  return (
    <Animated.View
      entering={reduced ? undefined : FadeInDown.duration(420)}
      style={styles.ticketWrap}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View
        style={[styles.sheet, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
      >
        <LinearGradient
          colors={t.colors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.band}
        >
          <View style={styles.bandDot} />
          <View style={styles.bandLine} />
        </LinearGradient>
        <View style={styles.lines}>
          <View style={[styles.bar, { width: '86%', backgroundColor: t.colors.border }]} />
          <View style={[styles.bar, { width: '64%', backgroundColor: t.colors.border }]} />
          <View style={[styles.bar, { width: '74%', backgroundColor: t.colors.border }]} />
        </View>
      </View>
      <View
        style={[styles.seal, { backgroundColor: t.colors.ok, borderColor: t.colors.background }]}
      >
        <Icon name="checkmark" size={26} color={t.colors.onPrimary} />
      </View>
    </Animated.View>
  );
}

/** A gradient tile with one icon: a step or a result, without any ring around it. */
export function GradientTile({ icon, size = 76 }: { icon: IconName; size?: number }) {
  const t = useTheme();
  return (
    <LinearGradient
      colors={t.colors.gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.tile, { width: size, height: size, borderRadius: size * 0.3 }]}
    >
      <Icon name={icon} size={Math.round(size * 0.46)} color="#FFFFFF" />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  ticketWrap: { width: 120, height: 140, alignItems: 'center', justifyContent: 'center' },
  sheet: {
    width: 104,
    height: 128,
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  band: {
    height: 38,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bandDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.9)' },
  bandLine: { flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.55)' },
  lines: { padding: 12, gap: 9 },
  bar: { height: 7, borderRadius: 3.5 },
  seal: {
    position: 'absolute',
    right: 0,
    bottom: 2,
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: { alignItems: 'center', justifyContent: 'center' },
});
