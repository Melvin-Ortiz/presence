import assert from 'node:assert/strict';
import test from 'node:test';

import { pick, toDownloads } from './build-downloads.mjs';

const release = {
  tag_name: 'v2.7.0',
  published_at: '2026-12-13T23:55:09Z',
  assets: [
    { name: 'Presence-v2.7.0-unsigned.ipa', size: 10, browser_download_url: 'https://x/ipa' },
    { name: 'Presence-v2.7.0.apk', size: 20, browser_download_url: 'https://x/apk' },
  ],
};

test('picks each installer by extension', () => {
  const d = toDownloads(release);
  assert.equal(d.version, '2.7.0');
  assert.equal(d.apk.url, 'https://x/apk');
  assert.equal(d.ipa.size, 10);
});

test('a download base replaces the release URL', () => {
  assert.equal(
    pick(release.assets, '.apk', 'https://files.example.org/presence/').url,
    'https://files.example.org/presence/Presence-v2.7.0.apk',
  );
});

test('no release gives an empty result', () => {
  assert.deepEqual(toDownloads(null), {});
  assert.equal(pick([], '.apk'), null);
});
