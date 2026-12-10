// Depth without drop shadows: elements read as raised tiles through a darker bottom edge (the
// tile's side, seen from slightly above) and, on gradient faces, a soft gloss on the upper half.
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, type ViewStyle } from 'react-native';

import { mix } from './color';
import type { Theme } from './theme';

/** Edge for surface-colored tiles (cards, selected segments). Combine after `borderColor`. */
export function raised(t: Theme, edge = 3): ViewStyle {
  const light = t.scheme === 'light';
  return {
    borderBottomWidth: edge,
    borderBottomColor: light
      ? mix(t.colors.border, '#3730A3', 0.2)
      : mix(t.colors.surface, '#000000', 0.55),
    borderTopColor: light ? t.colors.border : mix(t.colors.border, '#FFFFFF', 0.16),
  };
}

/** Edge for a colored face (gradient buttons, emblems): a deeper shade of its own color. */
export function raisedColor(color: string, edge = 3): ViewStyle {
  return { borderBottomWidth: edge, borderBottomColor: mix(color, '#000000', 0.32) };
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
