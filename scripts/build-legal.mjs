// Builds the public legal pages (site/legal/) from src/legal/documents.ts, the same documents the
// app shows at /legal. Run by .github/workflows/pages.yml before publishing site/, so the privacy
// policy and the terms have the public address that Google Play and search engines ask for.
//
//   node scripts/build-legal.mjs [outDir]
import { mkdirSync, writeFileSync } from 'node:fs';
import { register } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { escapeHtml } from './build-help.mjs';
import { syncRefs } from './site-assets.mjs';
import { siteFooter, siteHeader, THEME_BOOT } from './site-chrome.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_URL = 'https://getpresenceapp.com/';
const LEGAL_URL = `${SITE_URL}legal/`;

/** **bold** to <strong>; everything else escaped. */
function inline(text) {
  return escapeHtml(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

/** The small Markdown subset of the legal texts (src/legal/markdown.ts) as HTML. */
export function markdownToHtml(md) {
  const out = [];
  let para = [];
  let list = [];
  const flushPara = () => {
    if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`);
    para = [];
  };
  const flushList = () => {
    if (list.length) out.push(`<ul>${list.map((li) => `<li>${inline(li)}</li>`).join('')}</ul>`);
    list = [];
  };
  for (const raw of md.split('\n')) {
    const line = raw.trim();
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (!line) {
      flushPara();
      flushList();
    } else if (line === '---') {
      flushPara();
      flushList();
      out.push('<hr />');
    } else if (heading) {
      flushPara();
      flushList();
      // The page title is the only h1; the texts use ## and ###.
      const level = Math.max(heading[1].length, 2);
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
    } else if (line.startsWith('- ')) {
      flushPara();
      list.push(line.slice(2));
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return out.join('\n');
}

function head({ title, description, url, base, jsonLd }) {
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${url}" />
    <meta name="theme-color" content="#4f46e5" />
    <meta property="og:site_name" content="Presence" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="es_LA" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE_URL}img/og.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" href="${base}img/logo.webp" type="image/webp" />
    <link rel="apple-touch-icon" href="${base}brand/logo-email.png" />
    <script type="application/ld+json">${JSON.stringify(jsonLd).replaceAll('<', '\\u003c')}</script>
    <link rel="preload" href="${base}fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />
    ${THEME_BOOT}
    <link rel="stylesheet" href="${base}presence.css" />
    <link rel="stylesheet" href="${base}site.css" />
  </head>`;
}

function shell({ base, body }) {
  return `
  <body>
    <a class="skip" href="#contenido">Saltar al contenido</a>
    ${siteHeader(base, 'legal')}

    <main id="contenido" class="wrap legal-page">
${body}
    </main>

    ${siteFooter(base)}
    <script src="${base}releases.js"></script>
    <script src="${base}presence.js"></script>
  </body>
</html>
`;
}

function crumbs(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, item], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item,
    })),
  };
}

/** One document's page. */
export function renderDocument(doc, legal) {
  const url = `${LEGAL_URL}${doc.slug}/`;
  const [since] = legal.effectiveDate(doc);
  const title = `${doc.title} de Presence`;
  const description = `${doc.title} de Presence, la app gratis de ubicación familiar: ${doc.summary.replace(/\.$/, '').toLowerCase()}. Versión ${doc.version}, vigente desde el ${since}.`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': url,
        url,
        name: title,
        inLanguage: 'es',
        isPartOf: { '@id': `${SITE_URL}#website` },
        about: { '@id': `${SITE_URL}#app` },
        publisher: { '@type': 'Organization', name: legal.COMPANY },
      },
      crumbs([
        ['Presence', SITE_URL],
        ['Legal', LEGAL_URL],
        [doc.title, url],
      ]),
    ],
  };
  const body = `      <nav class="crumbs small muted" aria-label="Ruta"><a href="../../">Presence</a> › <a href="../">Legal</a> › ${escapeHtml(doc.title)}</nav>
      <article class="card legal-doc">
        <p class="eyebrow">Documento legal</p>
        <h1>${escapeHtml(doc.title)}</h1>
        <p class="muted small">${escapeHtml(legal.PRODUCT)}, un producto de ${escapeHtml(legal.COMPANY)}. Versión ${escapeHtml(doc.version)}. Vigente desde el ${escapeHtml(since)}.</p>
${markdownToHtml(legal.documentBody(doc))}
        <hr />
        <p class="small muted">${escapeHtml(legal.COPYRIGHT)} Dudas: <a href="mailto:${legal.LEGAL_EMAIL}">${legal.LEGAL_EMAIL}</a>.</p>
      </article>
      <p><a href="../">Ver todos los documentos legales</a></p>`;
  return (
    head({ title, description, url, base: '../../', jsonLd }) + shell({ base: '../../', body })
  );
}

/** The list of every document. */
export function renderIndex(legal) {
  const title = 'Documentos legales de Presence · Privacidad y términos';
  const description =
    'Política de privacidad, términos de uso y demás documentos legales de Presence, la app gratis para ver en tiempo real dónde están tu familia y tus amigos.';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': LEGAL_URL,
        url: LEGAL_URL,
        name: title,
        inLanguage: 'es',
        isPartOf: { '@id': `${SITE_URL}#website` },
        hasPart: legal.LEGAL_DOCUMENTS.map((d) => ({
          '@type': 'WebPage',
          name: d.title,
          url: `${LEGAL_URL}${d.slug}/`,
        })),
      },
      crumbs([
        ['Presence', SITE_URL],
        ['Legal', LEGAL_URL],
      ]),
    ],
  };
  const items = legal.LEGAL_DOCUMENTS.map(
    (d) =>
      `<li><a href="${d.slug}/"><strong>${escapeHtml(d.title)}</strong></a> <span class="muted">${escapeHtml(d.summary)} Versión ${escapeHtml(d.version)}.</span></li>`,
  ).join('\n          ');
  const body = `      <article class="card legal-doc">
        <p class="eyebrow">Legal</p>
        <h1>Documentos legales de Presence</h1>
        <p>Son los mismos que ves en la app, en <b>Ajustes › Acerca de Presence › Documentos legales</b>. Puedes escribirnos a <a href="mailto:${legal.LEGAL_EMAIL}">${legal.LEGAL_EMAIL}</a> si tienes dudas.</p>
        <ul class="legal-list">
          ${items}
        </ul>
      </article>`;
  return (
    head({ title, description, url: LEGAL_URL, base: '../', jsonLd }) + shell({ base: '../', body })
  );
}

async function main() {
  const out = process.argv[2] ?? join(root, 'site', 'legal');
  register('./ts-resolve.mjs', import.meta.url);
  const legal = await import(pathToFileURL(join(root, 'src', 'legal', 'documents.ts')).href);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'index.html'), syncRefs(renderIndex(legal), 'site/legal/index.html'));
  for (const doc of legal.LEGAL_DOCUMENTS) {
    mkdirSync(join(out, doc.slug), { recursive: true });
    writeFileSync(
      join(out, doc.slug, 'index.html'),
      syncRefs(renderDocument(doc, legal), `site/legal/${doc.slug}/index.html`),
    );
  }
  console.log(`Legal pages: ${legal.LEGAL_DOCUMENTS.length} documents -> ${out}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
