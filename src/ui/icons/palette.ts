// Colours of the glass family. `tone` picks the hue of the body; the gem stays amber (except
// on an amber body, where it turns indigo so it still reads).
export type GlassTone = 'brand' | 'danger' | 'ok' | 'warn' | 'neutral';

type Stops = readonly [string, string, string, string];
export type GlassColors = {
  body: Stops;
  bounce: string;
  deep: string;
  gem: Stops;
};

const AMBER: Stops = ['#FFFBEB', '#FCD34D', '#F59E0B', '#EA580C'];
const INDIGO_GEM: Stops = ['#EEF2FF', '#A5B4FC', '#6366F1', '#4338CA'];

const LIGHT: Record<GlassTone, GlassColors> = {
  brand: {
    body: ['#A5B4FC', '#6366F1', '#5B3FE0', '#7C3AED'],
    bounce: '#F0ABFC',
    deep: '#2E1065',
    gem: AMBER,
  },
  danger: {
    body: ['#FCA5A5', '#EF4444', '#DC2626', '#BE185D'],
    bounce: '#FDBA74',
    deep: '#450A0A',
    gem: AMBER,
  },
  ok: {
    body: ['#86EFAC', '#22C55E', '#16A34A', '#0F766E'],
    bounce: '#5EEAD4',
    deep: '#052E16',
    gem: AMBER,
  },
  warn: {
    body: ['#FDE68A', '#F59E0B', '#EA580C', '#DC2626'],
    bounce: '#FDE68A',
    deep: '#431407',
    gem: INDIGO_GEM,
  },
  neutral: {
    body: ['#CBD5E1', '#94A3B8', '#64748B', '#6366F1'],
    bounce: '#C7D2FE',
    deep: '#0F172A',
    gem: AMBER,
  },
};

const DARK: Record<GlassTone, GlassColors> = {
  brand: {
    body: ['#C7D2FE', '#818CF8', '#7C5CF0', '#A855F7'],
    bounce: '#F0ABFC',
    deep: '#2E1065',
    gem: AMBER,
  },
  danger: {
    body: ['#FECACA', '#F87171', '#EF4444', '#DB2777'],
    bounce: '#FDBA74',
    deep: '#450A0A',
    gem: AMBER,
  },
  ok: {
    body: ['#BBF7D0', '#4ADE80', '#22C55E', '#14B8A6'],
    bounce: '#5EEAD4',
    deep: '#052E16',
    gem: AMBER,
  },
  warn: {
    body: ['#FEF3C7', '#FBBF24', '#F97316', '#EF4444'],
    bounce: '#FDE68A',
    deep: '#431407',
    gem: INDIGO_GEM,
  },
  neutral: {
    body: ['#E2E8F0', '#94A3B8', '#78879C', '#818CF8'],
    bounce: '#C7D2FE',
    deep: '#0F172A',
    gem: AMBER,
  },
};

export function glassColors(tone: GlassTone, dark: boolean): GlassColors {
  return (dark ? DARK : LIGHT)[tone];
}

/** Line family, brand look: the stroke gradient and the glass fill. */
export function lineColors(dark: boolean) {
  return dark
    ? {
        stroke: ['#A5B4FC', '#8B7CF6', '#C084FC'] as const,
        fillTop: '#A5B4FC',
        fillTopOpacity: 0.42,
        fillBottom: '#7C3AED',
        fillBottomOpacity: 0.16,
        shine: 0.16,
        rim: 0.35,
      }
    : {
        stroke: ['#6366F1', '#6D4AE8', '#8B5CF6'] as const,
        fillTop: '#C7D2FE',
        fillTopOpacity: 0.75,
        fillBottom: '#8B5CF6',
        fillBottomOpacity: 0.14,
        shine: 0.5,
        rim: 0.85,
      };
}
