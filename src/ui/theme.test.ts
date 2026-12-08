import { contrastRatio, darkPalette, lightPalette, makeTheme, type Palette } from './theme';
import { resolveScheme } from './ThemeProvider';

// Text/background pairs the components actually render.
const pairs: [keyof Palette, keyof Palette, number][] = [
  ['text', 'background', 4.5],
  ['text', 'surface', 4.5],
  ['muted', 'surface', 4.5],
  ['muted', 'background', 4.5],
  ['subtle', 'surface', 4.5],
  ['primary', 'surface', 4.5],
  ['primary', 'primarySoft', 4.5],
  ['onPrimary', 'primary', 4.5],
  ['danger', 'surface', 4.5],
  ['danger', 'dangerSoft', 4.5],
  ['onDanger', 'danger', 4.5],
  ['ok', 'okSoft', 4.5],
  ['warn', 'warnSoft', 4.5],
  ['muted', 'surfaceAlt', 4.5],
  ['onBubbleMine', 'bubbleMine', 4.5],
  ['bubbleMineMeta', 'bubbleMine', 4.5],
  ['text', 'bubbleTheirs', 4.5],
  ['subtle', 'bubbleTheirs', 4.5],
  ['readTick', 'bubbleMine', 3],
  ['muted', 'chatBackground', 4.5],
];

describe.each([
  ['light', lightPalette],
  ['dark', darkPalette],
])('%s palette', (_name, palette) => {
  it.each(pairs)('%s on %s meets AA', (fg, bg, min) => {
    expect(contrastRatio(palette[fg] as string, palette[bg] as string)).toBeGreaterThanOrEqual(min);
  });

  it('white text on both gradient stops meets AA large text (3:1)', () => {
    for (const stop of lightPalette.gradient) {
      expect(contrastRatio('#FFFFFF', stop)).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('contrastRatio', () => {
  it('is 21 for black on white and 1 for equal colors', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
    expect(contrastRatio('#4F46E5', '#4F46E5')).toBe(1);
  });
});

describe('theme selection', () => {
  it('follows the system unless the person picked a mode', () => {
    expect(resolveScheme('system', 'dark')).toBe('dark');
    expect(resolveScheme('system', 'light')).toBe('light');
    expect(resolveScheme('system', null)).toBe('light');
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('dark', 'light')).toBe('dark');
  });

  it('builds a theme with the matching palette', () => {
    expect(makeTheme('dark').colors).toBe(darkPalette);
    expect(makeTheme('light').colors).toBe(lightPalette);
  });
});
