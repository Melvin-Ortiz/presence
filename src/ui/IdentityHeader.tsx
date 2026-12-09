// Identity header for Presence's main screens: a violet wash with depth, location waves seen
// in perspective and a 3D element on the right that varies by screen (art slot). It fades into
// the screen background at the bottom so the sections below continue without a seam.
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { mix, withAlpha } from './color';
import { Glow } from './Halo';
import { Illustration } from './Illustration';
import { Icon, Text } from './components';
import { spacing, type Theme } from './theme';
import { useTheme } from './ThemeProvider';

/** Per-screen 3D element for the header's right side (docs/11, sections 6 and 8). */
export function HeaderArt({
  name,
}: {
  name: 'headerSettings' | 'headerCircles' | 'headerChats' | 'headerJoin' | 'headerCreate';
}) {
  return (
    <View style={styles.artSlot}>
      <Illustration name={name} height={100} halo={false} priority="high" />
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
  /** Decorative element on the right (settings art by default; `false` for none). */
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
            <Glow size={150} color={t.colors.accent} strength={dark ? 1.1 : 0.8} />
          </View>
        )}
      </View>
      <View style={styles.art}>{art ?? <HeaderArt name="headerSettings" />}</View>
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
  glowAnchor: { position: 'absolute', right: 75, top: 60, width: 0, height: 0 },
  art: { position: 'absolute', top: 10, right: 0 },
  artSlot: { width: 150, height: 100 },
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
