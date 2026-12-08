// Design tokens for Presence v2 (docs/10-plan-v2.md, "Sistema de diseño").
// Every text/background pair used by the components meets WCAG AA (4.5:1 for body text).
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export type Palette = {
  background: string;
  surface: string;
  surfaceAlt: string;
  elevated: string;
  text: string;
  muted: string;
  subtle: string;
  primary: string;
  primaryPressed: string;
  primarySoft: string;
  onPrimary: string;
  accent: string;
  danger: string;
  dangerSoft: string;
  onDanger: string;
  border: string;
  divider: string;
  ok: string;
  okSoft: string;
  warn: string;
  warnSoft: string;
  /** Legacy alias kept for v1 screens. */
  dangerSurface: string;
  overlay: string;
  gradient: readonly [string, string];
  /** Chat: calm tinted bubbles instead of saturated gradients, read ticks in accent. */
  chatBackground: string;
  bubbleMine: string;
  onBubbleMine: string;
  bubbleMineMeta: string;
  bubbleTheirs: string;
  readTick: string;
};

export const lightPalette: Palette = {
  background: '#F7F7FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF0F6',
  elevated: '#FFFFFF',
  text: '#0F172A',
  muted: '#475569', // 7.2:1 on white
  subtle: '#64748B', // 4.7:1 on white, secondary labels only
  primary: '#4F46E5',
  primaryPressed: '#4338CA',
  primarySoft: '#EEF2FF',
  onPrimary: '#FFFFFF',
  accent: '#7C3AED',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
  onDanger: '#FFFFFF',
  border: '#E2E8F0',
  divider: '#EDF0F5',
  // Traffic light: always paired with a text label, never color alone.
  ok: '#15803D',
  okSoft: '#DCFCE7',
  warn: '#92400E',
  warnSoft: '#FEF3C7',
  dangerSurface: '#FEE2E2',
  overlay: 'rgba(15, 23, 42, 0.45)',
  gradient: ['#4F46E5', '#7C3AED'],
  chatBackground: '#EEF0F6',
  bubbleMine: '#E0E4FF',
  onBubbleMine: '#0F172A',
  bubbleMineMeta: '#4B5578',
  bubbleTheirs: '#FFFFFF',
  readTick: '#4F46E5',
};

export const darkPalette: Palette = {
  background: '#0B1020',
  surface: '#141A2E',
  surfaceAlt: '#212A4A',
  elevated: '#1A2138',
  text: '#F1F5F9',
  muted: '#A5B0C4', // 8:1 on surface
  subtle: '#97A3BC', // 6.4:1 on surface
  primary: '#818CF8',
  primaryPressed: '#6366F1',
  primarySoft: '#232B55',
  onPrimary: '#0B1020',
  accent: '#A78BFA',
  danger: '#F87171',
  dangerSoft: '#3B1520',
  onDanger: '#0B1020',
  border: '#323C62',
  divider: '#283156',
  ok: '#4ADE80',
  okSoft: '#153A26',
  warn: '#FACC15',
  warnSoft: '#33290A',
  dangerSurface: '#3B1520',
  overlay: 'rgba(0, 0, 0, 0.6)',
  gradient: ['#6366F1', '#8B5CF6'],
  chatBackground: '#0B1020',
  bubbleMine: '#2B3470',
  onBubbleMine: '#F1F5F9',
  bubbleMineMeta: '#B4BDE0',
  bubbleTheirs: '#1A2138',
  readTick: '#7DD3FC',
};

/** v1 screens import this directly; it is the light palette. */
export const colors = lightPalette;

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 };

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 };

/** Inter weights loaded in the root layout (src/ui/fonts.ts). */
export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const typography = {
  display: { fontFamily: fontFamily.bold, fontSize: 32, lineHeight: 38, letterSpacing: -0.6 },
  title: { fontFamily: fontFamily.bold, fontSize: 26, lineHeight: 32, letterSpacing: -0.4 },
  heading: { fontFamily: fontFamily.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  subheading: { fontFamily: fontFamily.semibold, fontSize: 17, lineHeight: 23 },
  body: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: fontFamily.semibold, fontSize: 16, lineHeight: 23 },
  label: { fontFamily: fontFamily.medium, fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 18 },
  overline: {
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof typography;

function shadow(elevation: number, opacity: number, radiusPx: number, y: number): ViewStyle {
  return Platform.select<ViewStyle>({
    android: { elevation },
    default: {
      shadowColor: '#0F172A',
      shadowOpacity: opacity,
      shadowRadius: radiusPx,
      shadowOffset: { width: 0, height: y },
    },
  });
}

export const shadows = {
  sm: shadow(2, 0.06, 6, 2),
  md: shadow(6, 0.1, 14, 6),
  lg: shadow(12, 0.16, 24, 12),
};

export type Theme = {
  scheme: 'light' | 'dark';
  colors: Palette;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  shadows: typeof shadows;
};

export function makeTheme(scheme: 'light' | 'dark'): Theme {
  return {
    scheme,
    colors: scheme === 'dark' ? darkPalette : lightPalette,
    spacing,
    radius,
    typography,
    shadows,
  };
}

/** Relative luminance contrast ratio (WCAG 2.x); used by the token tests. */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const n = hex.replace('#', '');
    const [r, g, bl] = [0, 2, 4].map((i) => {
      const c = parseInt(n.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
