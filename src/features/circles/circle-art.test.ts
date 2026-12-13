import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { CIRCLE_ART_SOURCE } from './circle-art';
import { CIRCLE_ART } from './circle-art-list';

describe('circle art', () => {
  it('has 30 unique ids that the circles.emblem constraint accepts', () => {
    expect(CIRCLE_ART).toHaveLength(30);
    expect(new Set(CIRCLE_ART.map((a) => a.id)).size).toBe(30);
    for (const a of CIRCLE_ART) expect(`a:${a.id}`).toMatch(/^a:[a-z0-9-]{1,32}$/);
  });

  it('has a file and a source for every id', () => {
    const dir = join(__dirname, '../../../assets/images/circles');
    for (const a of CIRCLE_ART) {
      expect(existsSync(join(dir, `circle-${a.id}.webp`))).toBe(true);
      expect(CIRCLE_ART_SOURCE[a.id]).toBeDefined();
    }
  });
});
