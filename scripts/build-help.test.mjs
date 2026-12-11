import assert from 'node:assert/strict';
import { test } from 'node:test';

import { escapeHtml, renderArticle, renderPage } from './build-help.mjs';

const article = {
  slug: 'prueba',
  topic: 'map',
  q: '¿<b>Hola</b>?',
  a: 'Revisa {saver}.',
  steps: ['Uno', 'Dos'],
  action: { label: 'Ajustes', href: '/settings' },
  platform: 'android',
};

test('escapes html', () => {
  assert.equal(
    escapeHtml(`<a href="x">'&</a>`),
    '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&lt;/a&gt;',
  );
});

test('renders an article with anchor, steps and no raw html', () => {
  const html = renderArticle(article);
  assert.match(html, /id="prueba"/);
  assert.match(html, /<ol><li>Uno<\/li><li>Dos<\/li><\/ol>/);
  assert.match(html, /Solo Android/);
  assert.doesNotMatch(html, /<b>Hola/);
  assert.doesNotMatch(html, /\{saver\}/);
});

test('hides the form without a key', () => {
  const page = renderPage({
    topics: [{ id: 'map', label: 'Mapa' }],
    articles: [article],
    promise: 'Pronto.',
  });
  assert.doesNotMatch(page, /<form/);
  assert.match(page, /Escribir a soporte/);
});

test('renders the form with a honeypot when configured', () => {
  const page = renderPage({
    topics: [{ id: 'map', label: 'Mapa' }],
    articles: [article],
    promise: 'Pronto.',
    supabaseUrl: 'https://x.supabase.co',
    supabaseKey: 'sb_publishable_x',
  });
  assert.match(page, /<form id="contact"/);
  assert.match(page, /name="website"/);
});

test('builds the real articles', async () => {
  const { ARTICLES, HELP_TOPICS } = await import('../src/features/help/articles.ts');
  const page = renderPage({ topics: HELP_TOPICS, articles: ARTICLES, promise: 'x' });
  for (const a of ARTICLES) assert.ok(page.includes(`id="${a.slug}"`), a.slug);
});
