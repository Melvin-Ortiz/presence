// Depth without drop shadows. A raised element sits on a base of its own shape, a few pixels
// lower and in a deeper shade: the base shows only below the face, so its edge follows the
// rounded corners and thins out to nothing at the sides instead of ending in a hard step.
// Pressing pushes the face down onto its base, like a key.
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { mix } from './color';
import type { Theme } from './theme';

/** Default height of the visible edge, in points. */
export const EDGE = 3;

export type BaseColors = readonly [string, string];

/** Base for surface-colored tiles (cards, selected segments), top to bottom. */
export function surfaceBase(t: Theme): BaseColors {
  return t.scheme === 'light'
    ? [mix(t.colors.border, '#3730A3', 0.1), mix(t.colors.border, '#3730A3', 0.3)]
    : [mix(t.colors.border, '#000000', 0.05), mix(t.colors.border, '#000000', 0.38)];
}

/** Base for a colored face (gradient buttons, emblems): deeper shades of its own color. */
export function colorBase(color: string): BaseColors {
  return [mix(color, '#000000', 0.18), mix(color, '#000000', 0.42)];
}

/**
 * Wraps a face (the child, which brings its own background, border and radius) with its base.
 * `style` is for layout (flex, margins); the edge adds `edge` points below the face. With
 * `base` null the space is kept but nothing is drawn, so siblings keep the same height.
 */
export function Raised({
  radius,
  base,
  edge = EDGE,
  pressed = false,
  style,
  children,
}: {
  radius: number;
  base: BaseColors | null;
  edge?: number;
  pressed?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return (
    <View style={[{ paddingBottom: edge }, style]}>
      {base ? (
        <LinearGradient
          pointerEvents="none"
          colors={base}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[StyleSheet.absoluteFill, { top: edge * 2, borderRadius: radius }]}
        />
      ) : null}
      <View style={[styles.face, pressed && { transform: [{ translateY: edge * 0.7 }] }]}>
        {children}
      </View>
    </View>
  );
}

/** Soft highlight on the upper half of a colored face. Put it first inside the face. */
export function Gloss({ radius }: { radius: number }) {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={['rgba(255,255,255,0.26)', 'rgba(255,255,255,0)']}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 0.55 }}
      style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
    />
  );
}

const styles = StyleSheet.create({
  face: { flexGrow: 1 },
});
