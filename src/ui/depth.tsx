// Depth without drop shadows. A raised element sits on a base of its own shape, a few pixels
// lower and in a deeper shade: the base shows only below the face, so its edge follows the
// rounded corners and thins out to nothing at the sides instead of ending in a hard step.
// Pressing pushes the face down onto its base, like a key.
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { mix } from './color';
import { radius as radii, type Theme } from './theme';
import { useTheme } from './ThemeProvider';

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

/**
 * Small glossy badge for an icon or a letter: a gradient of `color` with a top highlight and a
 * deeper edge, so it reads as a little 3D piece next to flat text. `round` makes it a disc.
 */
export function Gem({
  color,
  size = 40,
  round = false,
  children,
}: {
  color: string;
  size?: number;
  round?: boolean;
  children: ReactNode;
}) {
  const r = round ? size / 2 : Math.round(size * 0.3);
  return (
    <Raised radius={r} base={colorBase(color)} edge={2} style={{ width: size }}>
      <LinearGradient
        colors={[mix(color, '#FFFFFF', 0.2), mix(color, '#000000', 0.06)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.gem, { width: size, height: size, borderRadius: r }]}
      >
        <Gloss radius={r} />
        {children}
      </LinearGradient>
    </Raised>
  );
}

// Style keys that place a tile among its siblings: they go on the wrapper, not on the face.
const LAYOUT_KEYS = new Set([
  'margin',
  'marginTop',
  'marginBottom',
  'marginLeft',
  'marginRight',
  'marginHorizontal',
  'marginVertical',
  'flex',
  'flexGrow',
  'flexShrink',
  'flexBasis',
  'alignSelf',
  'width',
  'maxWidth',
  'minWidth',
]);

/**
 * A raised surface card: the face (surface color, hairline border, clipped corners) on its base.
 * Pass the card's usual style; placement keys (margins, flex, width) move to the wrapper.
 * `tint` replaces the surface color, `borderColor` the hairline color. `flat` drops the base:
 * depth is kept for what can be pressed and for headline cards, so content cards stay flat.
 */
export function Tile({
  style,
  tint,
  borderColor,
  pressed,
  flat: isFlat = false,
  children,
  ...a11y
}: Pick<ViewProps, 'accessible' | 'accessibilityLabel' | 'accessibilityRole'> & {
  style?: StyleProp<ViewStyle>;
  tint?: string;
  borderColor?: string;
  pressed?: boolean;
  flat?: boolean;
  children?: ReactNode;
}) {
  const t = useTheme();
  const flat = StyleSheet.flatten(style) ?? {};
  const outer: Record<string, unknown> = {};
  const face: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(flat)) (LAYOUT_KEYS.has(k) ? outer : face)[k] = v;
  const r = typeof flat.borderRadius === 'number' ? flat.borderRadius : radii.lg;
  return (
    <Raised
      radius={r}
      base={isFlat ? null : surfaceBase(t)}
      edge={isFlat ? 0 : EDGE}
      pressed={pressed}
      style={outer as ViewStyle}
    >
      <View
        {...a11y}
        style={[
          styles.tile,
          { borderRadius: r, backgroundColor: t.colors.surface, borderColor: t.colors.border },
          face as ViewStyle,
          tint ? { backgroundColor: tint } : null,
          borderColor ? { borderColor } : null,
        ]}
      >
        {children}
      </View>
    </Raised>
  );
}

const styles = StyleSheet.create({
  tile: { borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  gem: { alignItems: 'center', justifyContent: 'center' },
  face: { flexGrow: 1 },
});
