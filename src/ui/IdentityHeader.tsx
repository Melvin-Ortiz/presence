// Identity header for Presence's main screens: a violet wash with depth, location waves seen
// in perspective and a 3D element on the right that varies by screen (art slot). It fades into
// the screen background at the bottom so the sections below continue without a seam.
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { mix, withAlpha } from './color';
import { Glow, GroundHalo } from './Halo';
import { Icon, Text } from './components';
import { spacing, type Theme } from './theme';
import { useTheme } from './ThemeProvider';

/**
 * Glossy location pin standing on its waves, drawn in code. Stands in for the per-screen 3D
 * illustration (docs/11, section 6) until the PNG is added.
 */
export function Pin3D({ size = 72 }: { size?: number }) {
  const t = useTheme();
  const head = size * 0.62;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size * 1.9, height: size * 1.25, alignItems: 'center' }}
    >
      <GroundHalo
        width={size * 1.9}
        color={t.colors.primary}
        style={{ position: 'absolute', bottom: 0 }}
      />
      {/* Teardrop: a square with three round corners, turned 45°, so the sharp one points down. */}
      <View
        style={{
          width: head,
          height: head,
          marginTop: size * 0.17,
          borderTopLeftRadius: head / 2,
          borderTopRightRadius: head / 2,
          borderBottomLeftRadius: head / 2,
          borderBottomRightRadius: head * 0.08,
          transform: [{ rotate: '45deg' }],
          overflow: 'hidden',
          shadowColor: t.colors.primary,
          shadowOpacity: 0.45,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 10 },
          elevation: 10,
        }}
      >
        <LinearGradient
          colors={[t.colors.gradient[0], t.colors.gradient[1]]}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
        {/* Soft specular highlight on the upper-left. */}
        <LinearGradient
          colors={['rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.6, y: 0.6 }}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <View
        style={{
          position: 'absolute',
          top: size * 0.17 + head / 2 - head * 0.17 - head * 0.06,
          width: head * 0.34,
          height: head * 0.34,
          borderRadius: head,
          backgroundColor: '#FFFFFF',
        }}
      />
    </View>
  );
}

export function IdentityHeader({
  children,
  art,
  bleed = spacing.md,
  contentTop = spacing.lg,
  style,
}: {
  children: ReactNode;
  /** Decorative element on the right (3D pin by default; `false` for none). */
  art?: ReactNode;
  /** Horizontal padding of the screen, so the wash reaches the screen edges. */
  bleed?: number;
  /** Space above the content: raise it when the art would overlap a wide first line. */
  contentTop?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const dark = t.scheme === 'dark';
  const bg = t.colors.background;
  const top = identityTopColor(t);
  return (
    <View style={[styles.wrap, { marginHorizontal: -bleed, marginTop: -spacing.md }, style]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {/* Solid, vertical stops: the top row matches the navigation bar exactly (no seam). */}
        <LinearGradient
          colors={[top, mix(bg, t.colors.primary, dark ? 0.1 : 0.06), bg]}
          locations={[0, 0.6, 1]}
          style={StyleSheet.absoluteFill}
        />
        {/* Violet glow behind the art, for depth. */}
        {art === false ? null : (
          <View style={styles.glowAnchor}>
            <Glow size={190} color={t.colors.accent} strength={dark ? 1.4 : 1} />
          </View>
        )}
      </View>
      <View style={styles.art}>{art ?? <Pin3D size={64} />}</View>
      <View style={{ paddingHorizontal: bleed, paddingTop: contentTop, paddingBottom: spacing.xl }}>
        {children}
      </View>
    </View>
  );
}

/** Color of the header's top edge, for the navigation bar above it. */
export function identityTopColor(t: Theme): string {
  return mix(t.colors.background, t.colors.primary, t.scheme === 'dark' ? 0.22 : 0.13);
}

/** Stack options so the navigation bar continues into the identity header. */
export function useIdentityHeaderOptions() {
  const t = useTheme();
  return { headerStyle: { backgroundColor: identityTopColor(t) }, headerShadowVisible: false };
}

/** Small "● Compartiendo ubicación" pill used in identity headers. */
export function PresenceChip({ live, label }: { live: boolean; label: string }) {
  const t = useTheme();
  const tone = live ? t.colors.ok : t.colors.warn;
  return (
    <View
      style={[
        styles.chip,
        { backgroundColor: withAlpha(t.colors.surface, t.scheme === 'dark' ? 0.75 : 0.9) },
      ]}
    >
      <Icon name={live ? 'radio-outline' : 'pause-circle-outline'} size={15} color={tone} />
      <Text variant="label" color={tone}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  glowAnchor: { position: 'absolute', right: 59, top: 62, width: 0, height: 0 },
  art: { position: 'absolute', top: 10, right: -2 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
});
