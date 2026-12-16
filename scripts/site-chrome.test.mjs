import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { PAGES, siteFooter, siteHeader, squash, syncChrome } from './site-chrome.mjs';

test('static pages carry the current header, footer and theme script', () => {
  for (const page of PAGES) {
    const html = readFileSync(new URL(`../${page.file}`, import.meta.url), 'utf8');
    assert.equal(
      squash(syncChrome(html, page)),
      squash(html),
      `${page.file} is out of date: run node scripts/site-chrome.mjs && npx prettier --write site`,
    );
  }
});

test('marks the current page and keeps the only ownership line', () => {
  assert.match(siteHeader('../', 'estado'), /href="\.\.\/estado\/" aria-current="page"/);
  assert.doesNotMatch(siteHeader('', 'inicio'), /aria-current/);
  assert.match(siteFooter(''), /© 2026 Quisoft One\. Todos los derechos reservados\./);
});

test('fails loudly when a marker is missing', () => {
  assert.throws(() => syncChrome('<html></html>', { file: 'x.html', base: '' }), /missing/);
});
