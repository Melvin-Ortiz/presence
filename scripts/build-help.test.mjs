import assert from 'node:assert/strict';
import { test } from 'node:test';

import { escapeHtml, helpJsonLd, renderArticle, renderPage } from './build-help.mjs';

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
  assert.match(page, /href="mailto:soporte@getpresenceapp\.com"/);
});

test('builds the real articles', async () => {
  const { ARTICLES, HELP_TOPICS } = await import('../src/features/help/articles.ts');
  const page = renderPage({ topics: HELP_TOPICS, articles: ARTICLES, promise: 'x' });
  for (const a of ARTICLES) assert.ok(page.includes(`id="${a.slug}"`), a.slug);
});

test('describes every article as a question for search engines', async () => {
  const { ARTICLES, HELP_TOPICS } = await import('../src/features/help/articles.ts');
  const page = renderPage({ topics: HELP_TOPICS, articles: ARTICLES, promise: 'x' });
  assert.match(page, /<link rel="canonical" href="https:\/\/getpresenceapp\.com\/ayuda\/" \/>/);
  const json = page.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)[1];
  const faq = JSON.parse(json)['@graph'].find((n) => n['@type'] === 'FAQPage');
  assert.equal(faq.mainEntity.length, ARTICLES.length);
  for (const q of faq.mainEntity) assert.ok(q.acceptedAnswer.text.length > 0, q.name);
  assert.ok(!json.includes('{saver}'));
});

test('structured data cannot close its script tag', () => {
  const json = helpJsonLd([{ slug: 'x', topic: 'map', q: '</script>', a: '<b>' }]);
  assert.ok(!json.includes('<'));
  assert.equal(JSON.parse(json)['@graph'][0].mainEntity[0].name, '</script>');
});
