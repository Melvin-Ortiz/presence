import { Image } from 'expo-image';
import type { ImageStyle, StyleProp } from 'react-native';

import { useTheme } from './ThemeProvider';

// Intrinsic size of both files (same framing for light and dark).
const ASPECT = 1242 / 1241;

const LIGHT = require('../../assets/images/brand/logo-mark.png');
const DARK = require('../../assets/images/brand/logo-mark-dark.png');

/**
 * The Presence symbol, in the version made for the active theme. The PNG is 1242 px wide and is
 * only ever drawn smaller, so it is downscaled by the platform and never enlarged.
 */
export function BrandMark({ size, style }: { size: number; style?: StyleProp<ImageStyle> }) {
  const t = useTheme();
  return (
    <Image
      source={t.scheme === 'dark' ? DARK : LIGHT}
      style={[{ width: size, height: size / ASPECT }, style]}
      contentFit="contain"
      decodeFormat="argb"
      allowDownscaling
      priority="high"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
