import { shapeFor } from './map';
import { SHAPES, type ShapeKey } from './shapes';

const KEYS = Object.keys(SHAPES) as ShapeKey[];

describe('icon shapes', () => {
  it('every shape has a body and only well-formed paths', () => {
    for (const k of KEYS) {
      const s = SHAPES[k] as {
        b: readonly (string | readonly [string, string])[];
        a?: readonly (string | readonly [string, string])[];
        w?: readonly (string | readonly [string, string])[];
        m?: readonly string[];
        n?: readonly string[];
      };
      expect(s.b.length).toBeGreaterThan(0);
      const all = [...s.b, ...(s.a ?? []), ...(s.w ?? [])].map((p) =>
        typeof p === 'string' ? p : p[0],
      );
      for (const d of [...all, ...(s.m ?? []), ...(s.n ?? [])]) {
        expect(d).toMatch(/^M[-\d.]/);
        expect(d).not.toMatch(/NaN|undefined/);
      }
    }
  });

  it('sparkles sit inside the 48 grid and only come as a pair', () => {
    for (const k of KEYS) {
      const s = (SHAPES[k] as { s?: readonly (readonly [number, number])[] }).s;
      if (!s) continue;
      expect(s).toHaveLength(2);
      for (const [x, y] of s) {
        expect(x).toBeGreaterThan(4);
        expect(x).toBeLessThan(44);
        expect(y).toBeGreaterThan(4);
        expect(y).toBeLessThan(44);
      }
    }
  });
});

describe('icon names', () => {
  it('maps Ionicons names, with or without -outline, to a shape that exists', () => {
    expect(shapeFor('people')).toBe('personas');
    expect(shapeFor('people-outline')).toBe('personas');
    expect(shapeFor('shield-checkmark-outline')).toBe('escudo');
    expect(shapeFor('time-outline')).toBe('reloj');
  });

  it('keeps plain glyphs for controls', () => {
    for (const n of ['chevron-forward', 'close', 'add', 'checkmark', 'arrow-back', 'send']) {
      expect(shapeFor(n)).toBeNull();
    }
  });
});
