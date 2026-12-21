import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// The live link page draws the same illustrated avatars as the app (src/ui/avatar-art.ts) from
// small copies in site/img/avatars, listed in site/ver/avatars.json.
test('every app avatar has a web copy for the live link page', () => {
  const art = [...read('src/ui/avatar-art.ts').matchAll(/avatars\/(avatar-[^']+\.webp)/g)].map(
    (m) => m[1],
  );
  const web = JSON.parse(read('site/ver/avatars.json'));
  const files = new Set(Object.values(web).map((a) => a.f));
  for (const f of art) {
    assert.ok(files.has(f), `${f} is missing from site/ver/avatars.json`);
    assert.ok(
      existsSync(new URL(`../site/img/avatars/${f}`, import.meta.url)),
      `site/img/avatars/${f} is missing`,
    );
  }
});
