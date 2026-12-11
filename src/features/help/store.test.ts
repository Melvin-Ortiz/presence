import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import releases from '@/lib/releases.json';

// Store listing texts (store/) must fit each store's field limits.
const root = join(__dirname, '..', '..', '..', 'store');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

const LIMITS: [string, number][] = [
  ['android/es-419/title.txt', 30],
  ['android/es-419/short_description.txt', 80],
  ['android/es-419/full_description.txt', 4000],
  ['android/es-419/changelogs/default.txt', 500],
  ['ios/es-MX/name.txt', 30],
  ['ios/es-MX/subtitle.txt', 30],
  ['ios/es-MX/keywords.txt', 100],
  ['ios/es-MX/promotional_text.txt', 170],
  ['ios/es-MX/description.txt', 4000],
  ['ios/es-MX/release_notes.txt', 4000],
];

describe('store listing', () => {
  it.each(LIMITS)('%s fits in %i characters', (path, max) => {
    const text = read(path).trim();
    expect(text.length).toBeGreaterThan(0);
    expect([...text].length).toBeLessThanOrEqual(max);
  });

  it('release notes match the latest release', () => {
    const latest = releases[0].changes.map((c) => `• ${c}`).join('\n');
    expect(read('android/es-419/changelogs/default.txt').trim()).toBe(latest);
    expect(read('ios/es-MX/release_notes.txt').trim()).toBe(latest);
  });

  it('keywords are comma separated without spaces', () => {
    expect(read('ios/es-MX/keywords.txt').trim()).toMatch(/^[a-záéíóúñ]+(,[a-záéíóúñ]+)*$/);
  });
});
