import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';
import { redirectPage } from './build-pages-redirect.mjs';

function target(pathname, search = '', hash = '') {
  const script = redirectPage().match(/<script>([\s\S]*?)<\/script>/)[1];
  let to = null;
  const location = { pathname, search, hash, replace: (u) => (to = u) };
  vm.runInNewContext(script, { location });
  return to;
}

test('keeps the path, query and hash on the new domain', () => {
  assert.equal(target('/presence/'), 'https://getpresenceapp.com/');
  assert.equal(target('/presence'), 'https://getpresenceapp.com/');
  assert.equal(
    target('/presence/instalar/', '', '#android'),
    'https://getpresenceapp.com/instalar/#android',
  );
  assert.equal(target('/presence/ver/', '?t=abc', '#k'), 'https://getpresenceapp.com/ver/?t=abc#k');
});

test('never links to GitHub', () => {
  assert.doesNotMatch(redirectPage(), /github/i);
});
