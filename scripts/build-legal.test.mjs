import assert from 'node:assert/strict';
import { test } from 'node:test';

import { markdownToHtml, renderDocument, renderIndex } from './build-legal.mjs';

const doc = {
  slug: 'privacidad',
  title: 'Política de Privacidad',
  summary: 'Qué datos usamos y para qué.',
  version: '1.4',
  body: '## 1. Uno\n\nTexto **fuerte** <b>no</b>.\n\n- a\n- b\n\n### Sub\n\n---\n',
};
const legal = {
  PRODUCT: 'Presence',
  COMPANY: 'Quisoft One',
  COPYRIGHT: '© 2026 Quisoft One.',
  LEGAL_EMAIL: 'soporte@getpresenceapp.com',
  LEGAL_DOCUMENTS: [doc],
  effectiveDate: () => ['16 de diciembre de 2026', '16 dic 2026'],
  documentBody: (d) => d.body.trim(),
};

test('turns the legal markdown into html without raw tags', () => {
  const html = markdownToHtml(doc.body);
  assert.match(html, /<h2>1\. Uno<\/h2>/);
  assert.match(html, /<h3>Sub<\/h3>/);
  assert.match(html, /<strong>fuerte<\/strong>/);
  assert.match(html, /<ul><li>a<\/li><li>b<\/li><\/ul>/);
  assert.match(html, /<hr \/>/);
  assert.doesNotMatch(html, /<b>no/);
});

test('a document page has one h1, its canonical address and the version', () => {
  const page = renderDocument(doc, legal);
  assert.equal(page.match(/<h1>/g).length, 1);
  assert.match(page, /rel="canonical" href="https:\/\/getpresenceapp.com\/legal\/privacidad\/"/);
  assert.match(page, /Versión 1\.4/);
  assert.doesNotMatch(page, /alt=""/);
});

test('the index links every document', () => {
  const page = renderIndex(legal);
  assert.match(page, /href="privacidad\/"/);
  assert.match(page, /CollectionPage/);
});
