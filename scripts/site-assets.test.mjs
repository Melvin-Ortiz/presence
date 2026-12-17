import assert from 'node:assert/strict';
import { test } from 'node:test';

import { artBoot, plan, syncRefs, versioned } from './site-assets.mjs';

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
  assert.match(html, /"a":\["l\.webp","d\.webp","x",2,1\]/);
});
