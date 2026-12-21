import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { frameArt } from './art-frame';
import { ILLUSTRATIONS } from './illustrations';

const art = { source: 0, size: [1000, 800], box: [100, 100, 900, 500] } as const;

describe('frameArt', () => {
  it('fits the visible content in the slot and centers it', () => {
    const f = frameArt(art, 200, 200, 1);
    expect(f.contentWidth).toBe(200); // limited by width: 800 px of content -> 200 dp
    expect(f.contentHeight).toBe(100);
    expect(f.width).toBe(250);
    expect(f.left).toBe(-25); // the transparent margin spills out, the content sits at 0..200
    expect(f.top).toBe(25);
  });

  it('never draws more than one image pixel per screen pixel', () => {
    const f = frameArt(art, 5000, 5000, 3);
    expect(f.width).toBeCloseTo(1000 / 3); // 1000 px on a 3x screen
  });
});

/** Width and height from a WebP header (VP8X, lossless VP8L or lossy VP8). */
function webpSize(file: string): [number, number] {
  const b = readFileSync(file);
  const chunk = b.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (chunk === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
  }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

describe('ILLUSTRATIONS', () => {
  const names = Object.keys(ILLUSTRATIONS) as (keyof typeof ILLUSTRATIONS)[];
  const file = (name: string, dark: boolean) =>
    join(
      __dirname,
      '../../assets/images/illustrations',
      `${name.replace(/[A-Z0-9]/g, (c) => `-${c.toLowerCase()}`)}${dark ? '-dark' : ''}.webp`,
    );

  it.each(names)('%s: sizes match the files and the box is inside them', (name) => {
    for (const dark of [false, true]) {
      const art = ILLUSTRATIONS[name][dark ? 'dark' : 'light'];
      expect(webpSize(file(name, dark))).toEqual([...art.size]);
      const [x0, y0, x1, y1] = art.box;
      expect(x0).toBeGreaterThanOrEqual(0);
      expect(y0).toBeGreaterThanOrEqual(0);
      expect(x1).toBeLessThanOrEqual(art.size[0]);
      expect(y1).toBeLessThanOrEqual(art.size[1]);
      expect(x1 - x0).toBeGreaterThan(100);
    }
  });
});
