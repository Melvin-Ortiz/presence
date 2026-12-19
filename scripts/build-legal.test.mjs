import assert from 'node:assert/strict';
import { test } from 'node:test';

import { blocksHtml, loadLegal, renderDocument, renderIndex } from './build-legal.mjs';

const { legal, parseMarkdown } = await loadLegal();

test('groups bullets into one list and escapes html', () => {
  const html = blocksHtml([
    { type: 'h2', spans: [{ text: '1. <Uno>' }] },
    { type: 'li', spans: [{ text: 'a', bold: true }] },
    { type: 'li', spans: [{ text: 'b' }] },
    { type: 'p', spans: [{ text: 'fin' }] },
  ]);
  assert.equal(
    html,
    '<h2>1. &lt;Uno&gt;</h2>\n<ul><li><strong>a</strong></li><li>b</li></ul>\n<p>fin</p>',
  );
});

test('every document renders with its title, version and no pending placeholder', () => {
  for (const doc of legal.LEGAL_DOCUMENTS) {
    const html = renderDocument(doc, legal, parseMarkdown);
    assert.match(html, new RegExp(`<h1>${doc.title}</h1>`));
    assert.match(html, new RegExp(`Versión ${doc.version.replace('.', '\\.')}`));
    assert.match(html, new RegExp(`href="https://getpresenceapp.com/legal/${doc.slug}/"`));
    assert.doesNotMatch(html, /\{[A-ZÁÉÍÓÚÑ_/]+\}/, doc.slug);
    assert.match(html, /aria-current="page"/);
  }
});

test('the privacy policy page says how to delete data and names the providers', () => {
  const doc = legal.legalDocument('privacidad');
  const html = renderDocument(doc, legal, parseMarkdown);
  assert.match(html, /Cuánto tiempo los guardamos/);
  assert.match(html, /elimina tu cuenta/i);
  assert.match(html, /Proveedores/);
});

test('the index links every document', () => {
  const html = renderIndex(legal);
  for (const doc of legal.LEGAL_DOCUMENTS) assert.match(html, new RegExp(`href="${doc.slug}/"`));
});
