import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { artBoot, plan, sizedPath, srcsetOf, syncRefs, versioned } from './site-assets.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('art.json and the pages name every asset with its current hash', () => {
  for (const p of plan()) {
    assert.equal(
      p.stale,
      false,
      `${p.file} is out of date: run node scripts/site-assets.mjs && npx prettier --write site`,
    );
  }
});

test('a version follows the bytes and replaces an old one', () => {
  const v = versioned('presence.css');
  assert.match(v, /^presence\.css\?v=[0-9a-f]{10}$/);
  assert.equal(versioned('presence.css?v=0000000000'), v);
});

test('versions local styles, scripts and art, and leaves the rest alone', () => {
  const html =
    '<link href="../presence.css" /><img src="../img/logo.webp" />' +
    '<script src="config.js"></script><link href="https://x.example/a.css" />';
  const out = syncRefs(html, 'site/ver/index.html');
  assert.match(out, /href="\.\.\/presence\.css\?v=[0-9a-f]{10}"/);
  assert.match(out, /src="\.\.\/img\/logo\.webp"/);
  assert.match(out, /src="config\.js"/);
  assert.match(out, /href="https:\/\/x\.example\/a\.css"/);
});

test('the boot block carries both themes of each slot', () => {
  const html = artBoot({
    slots: { a: { light: 'l.webp', dark: 'd.webp', alt: 'x', width: 2, height: 1 } },
  });
  assert.match(html, /"a":\["l\.webp","d\.webp","x",2,1,"","","100vw"\]/);
});

test('the smaller copies of an art piece become a versioned srcset ending at its full width', () => {
  const set = srcsetOf('img/art/hero-main.webp', [640, 800], 1152);
  assert.match(
    set,
    /^img\/art\/hero-main-640w\.webp\?v=[0-9a-f]{10} 640w, img\/art\/hero-main-800w\.webp\?v=[0-9a-f]{10} 800w, img\/art\/hero-main\.webp\?v=[0-9a-f]{10} 1152w$/,
  );
  assert.equal(srcsetOf('img/art/hero-main.webp', [], 1152), '');
});

test('every smaller copy listed in art.json exists', () => {
  const { slots } = JSON.parse(readFileSync(join(root, 'site/art.json'), 'utf8'));
  for (const s of Object.values(slots))
    for (const theme of ['light', 'dark'])
      for (const w of s[`${theme}Widths`] || [])
        assert.ok(existsSync(join(root, 'site', sizedPath(s[theme], w))), sizedPath(s[theme], w));
});

test('the live page preloads the same map library version that ver.js imports', () => {
  const js = readFileSync(join(root, 'site/ver/ver.js'), 'utf8');
  const html = readFileSync(join(root, 'site/ver/index.html'), 'utf8');
  const lib = js.match(/const MAPLIBRE = '([^']+)'/)[1];
  assert.ok(html.includes(`href="${lib}"`), `site/ver/index.html should modulepreload ${lib}`);
  const css = lib.replace(/maplibre-gl\.mjs$/, 'maplibre-gl.css');
  assert.ok(html.includes(`href="${css}"`), `site/ver/index.html should load ${css}`);
});
