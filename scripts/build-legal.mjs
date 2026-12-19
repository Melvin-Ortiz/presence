// Builds the public legal pages (site/legal/) from src/legal/documents.ts, the same documents the
// app shows at /legal. Run by .github/workflows/pages.yml before publishing site/.
//
//   node scripts/build-legal.mjs [outDir]
//
// App Store Connect and Google Play ask for a public privacy policy URL
// (https://getpresenceapp.com/legal/privacidad/) and a page that explains how to delete the
// account (https://getpresenceapp.com/legal/eliminacion/).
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

/** Inline Markdown spans (from src/legal/markdown.ts) as HTML. */
function spansHtml(spans) {
  return spans
    .map((s) => (s.bold ? `<strong>${escapeHtml(s.text)}</strong>` : escapeHtml(s.text)))
    .join('');
}

/**
 * Blocks from parseMarkdown as HTML. Consecutive bullets become one list. The document title is
 * the page's own h1, so the body's headings start at h2.
 */
export function blocksHtml(blocks) {
  const out = [];
  let list = [];
  const flush = () => {
    if (list.length) out.push(`<ul>${list.join('')}</ul>`);
    list = [];
  };
  for (const b of blocks) {
    if (b.type === 'li') {
      list.push(`<li>${spansHtml(b.spans)}</li>`);
      continue;
    }
    flush();
    if (b.type === 'hr') out.push('<hr />');
    else if (b.type === 'p') out.push(`<p>${spansHtml(b.spans)}</p>`);
    else out.push(`<${b.type}>${spansHtml(b.spans)}</${b.type}>`);
  }
  flush();
  return out.join('\n');
}

function head({ title, description, url, base }) {
  return `<head>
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
    <meta property="og:image" content="${SITE_URL}img/og.png" />
    <link rel="icon" href="${base}img/logo.webp" type="image/webp" />
    <link rel="apple-touch-icon" href="${base}brand/logo-email.png" />
    <link rel="preload" href="${base}fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />
    ${THEME_BOOT}
    <link rel="stylesheet" href="${base}presence.css" />
    <link rel="stylesheet" href="${base}site.css" />
  </head>`;
}

function docNav(docs, base, current) {
  const links = docs
    .map((d) => {
      const cur = d.slug === current ? ' aria-current="page"' : '';
      return `<a href="${base}legal/${d.slug}/"${cur}>${escapeHtml(d.title)}</a>`;
    })
    .join('');
  return `<nav class="topic-nav" aria-label="Documentos legales">${links}</nav>`;
}

function page({ title, description, url, base, docs, current, main }) {
  return `<!doctype html>
<html lang="es">
  ${head({ title, description, url, base })}
  <body>
    <a class="skip" href="#contenido">Saltar al contenido</a>
    ${siteHeader(base, 'legal')}

    <main id="contenido" class="wrap help-page legal-page">
      <div class="help-grid">
        <aside class="help-side">
          <p class="eyebrow">Documentos legales</p>
          ${docNav(docs, base, current)}
        </aside>
        <div class="help-main">
${main}
        </div>
      </div>
    </main>

    ${siteFooter(base)}
    <script src="${base}releases.js"></script>
    <script src="${base}presence.js"></script>
  </body>
</html>
`;
}

/** One document's page. `legal` is the module src/legal/documents.ts. */
export function renderDocument(doc, legal, parseMarkdown) {
  const base = '../../';
  const [since] = legal.effectiveDate(doc);
  const body = blocksHtml(parseMarkdown(legal.documentBody(doc)));
  const main = `          <article class="legal-doc">
            <h1>${escapeHtml(doc.title)}</h1>
            <p class="muted">${escapeHtml(legal.PRODUCT)}, un producto de ${escapeHtml(legal.COMPANY)}. Versión ${escapeHtml(doc.version)}, vigente desde el ${escapeHtml(since)}.</p>
${body}
            <hr />
            <p class="muted">${escapeHtml(legal.COPYRIGHT)} Contacto: <a href="mailto:${legal.LEGAL_EMAIL}">${legal.LEGAL_EMAIL}</a>.</p>
          </article>`;
  return page({
    title: `${doc.title} · Presence`,
    description: `${doc.title} de Presence: ${doc.summary}`,
    url: `${LEGAL_URL}${doc.slug}/`,
    base,
    docs: legal.LEGAL_DOCUMENTS,
    current: doc.slug,
    main,
  });
}

/** The list of documents. */
export function renderIndex(legal) {
  const items = legal.LEGAL_DOCUMENTS.map(
    (d) =>
      `<li><a href="${d.slug}/"><strong>${escapeHtml(d.title)}</strong></a>. ${escapeHtml(d.summary)} <span class="muted">Versión ${escapeHtml(d.version)}.</span></li>`,
  ).join('');
  const main = `          <article class="legal-doc">
            <h1>Documentos legales</h1>
            <p>Los mismos documentos que ves en la app, en Ajustes › Documentos legales. ${escapeHtml(legal.PRODUCT)} es un producto de ${escapeHtml(legal.COMPANY)}.</p>
            <ul>${items}</ul>
            <p>Para borrar tu cuenta, entra en la app en Ajustes › Eliminar cuenta. Si no puedes entrar, escríbenos a <a href="mailto:${legal.LEGAL_EMAIL}">${legal.LEGAL_EMAIL}</a> desde el correo de tu cuenta.</p>
          </article>`;
  return page({
    title: 'Documentos legales · Presence',
    description:
      'Política de privacidad, términos de uso, eliminación de cuenta y demás documentos legales de Presence.',
    url: LEGAL_URL,
    base: '../',
    docs: legal.LEGAL_DOCUMENTS,
    current: '',
    main,
  });
}

// documents.ts imports its texts without the .ts extension, as the app's bundler allows. Node
// needs the extension, so this hook adds it for relative imports inside src/.
const RESOLVE_TS = `
export async function resolve(specifier, context, next) {
  try {
    return await next(specifier, context);
  } catch (err) {
    if (specifier.startsWith('.') && context.parentURL?.endsWith('.ts')) {
      return next(specifier + '.ts', context);
    }
    throw err;
  }
}`;

export async function loadLegal() {
  register(`data:text/javascript,${encodeURIComponent(RESOLVE_TS)}`, pathToFileURL(root + '/'));
  const legal = await import(pathToFileURL(join(root, 'src', 'legal', 'documents.ts')).href);
  const { parseMarkdown } = await import(
    pathToFileURL(join(root, 'src', 'legal', 'markdown.ts')).href
  );
  return { legal, parseMarkdown };
}

async function main() {
  const out = process.argv[2] ?? join(root, 'site', 'legal');
  const { legal, parseMarkdown } = await loadLegal();
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'index.html'), syncRefs(renderIndex(legal), 'site/legal/index.html'));
  for (const doc of legal.LEGAL_DOCUMENTS) {
    const dir = join(out, doc.slug);
    mkdirSync(dir, { recursive: true });
    const html = renderDocument(doc, legal, parseMarkdown);
    writeFileSync(join(dir, 'index.html'), syncRefs(html, `site/legal/${doc.slug}/index.html`));
  }
  console.log(`Legal pages: ${legal.LEGAL_DOCUMENTS.length} documents -> ${out}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
