// Builds the public help center (site/ayuda/) from src/features/help/articles.ts, the same
// articles the app shows. Run by .github/workflows/pages.yml before publishing site/.
//
//   SUPABASE_URL=… SUPABASE_KEY=<publishable key> node scripts/build-help.mjs [outDir]
//
// The publishable key is public by design (it ships inside the app) and only lets the contact
// form call create_support_ticket, which the database rate-limits. Without it the form is hidden
// and the page points to the app instead.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { syncRefs } from './site-assets.mjs';
import { siteFooter, siteHeader, THEME_BOOT } from './site-chrome.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export const CATEGORIES = [
  ['map', 'Mapa y ubicación'],
  ['chat', 'Chats'],
  ['notifications', 'Avisos'],
  ['account', 'Cuenta'],
  ['idea', 'Sugerencia'],
  ['other', 'Otro'],
];

// The app fills this from its location settings; the web says the same in general words.
const SAVER = 'envía menos seguido cuando queda poca batería.';

export function escapeHtml(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const PLATFORM = { ios: 'Solo iPhone', android: 'Solo Android' };

const SITE_URL = 'https://getpresenceapp.com/';
const PAGE_URL = `${SITE_URL}ayuda/`;

/** Plain text of an answer: the answer and its steps, as one paragraph. */
export function answerText(a) {
  return [a.a, ...(a.steps ?? [])].join(' ').replaceAll('{saver}', SAVER);
}

/**
 * Structured data for search engines and AI assistants: the page as a FAQPage (every article is a
 * question with its answer) and its place in the site. «<» is escaped so no answer can close the
 * script tag.
 */
export function helpJsonLd(articles) {
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'FAQPage',
        '@id': PAGE_URL,
        url: PAGE_URL,
        name: 'Ayuda de Presence',
        inLanguage: 'es',
        isPartOf: { '@id': `${SITE_URL}#website` },
        about: { '@id': `${SITE_URL}#app` },
        mainEntity: articles.map((a) => ({
          '@type': 'Question',
          name: a.q,
          url: `${PAGE_URL}#${a.slug}`,
          acceptedAnswer: { '@type': 'Answer', text: answerText(a) },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Presence', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Ayuda', item: PAGE_URL },
        ],
      },
    ],
  };
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}

export function renderArticle(a) {
  const text = (s) => escapeHtml(s.replaceAll('{saver}', SAVER));
  const steps = a.steps?.length
    ? `<ol>${a.steps.map((s) => `<li>${text(s)}</li>`).join('')}</ol>`
    : '';
  const where = a.action ? `<p class="muted">En la app: ${text(a.action.label)}.</p>` : '';
  const tag = a.platform ? ` <span class="badge">${PLATFORM[a.platform]}</span>` : '';
  const search = escapeHtml(
    [a.q, a.a, ...(a.steps ?? [])].join(' ').replaceAll('{saver}', SAVER).toLowerCase(),
  );
  return (
    `<details class="faq" id="${escapeHtml(a.slug)}" data-search="${search}">` +
    `<summary>${text(a.q)}${tag}</summary>` +
    `<div class="faq-body"><p>${text(a.a)}</p>${steps}${where}` +
    `<p><a class="anchor" href="#${escapeHtml(a.slug)}">Enlace a esta respuesta</a></p></div>` +
    `</details>`
  );
}

/** Public support mailbox (Hostinger). Same address as LEGAL_EMAIL in src/legal/documents.ts. */
export const SUPPORT_EMAIL = 'soporte@getpresenceapp.com';

export function renderPage({ topics, articles, promise, supabaseUrl, supabaseKey }) {
  const sections = topics
    .map((t) => {
      const items = articles.filter((a) => a.topic === t.id);
      if (!items.length) return '';
      return (
        `<section class="topic" id="tema-${t.id}" aria-labelledby="h-${t.id}">` +
        `<h2 id="h-${t.id}">${escapeHtml(t.label)}</h2>${items.map(renderArticle).join('')}</section>`
      );
    })
    .join('\n');
  const nav = topics
    .filter((t) => articles.some((a) => a.topic === t.id))
    .map((t) => `<a href="#tema-${t.id}">${escapeHtml(t.label)}</a>`)
    .join('');
  const options = CATEGORIES.map(
    ([id, label]) => `<option value="${id}">${escapeHtml(label)}</option>`,
  ).join('');
  const form =
    supabaseUrl && supabaseKey
      ? `<form id="contact" class="contact" data-url="${escapeHtml(supabaseUrl)}" data-key="${escapeHtml(supabaseKey)}">
          <label>Tema<select name="category" required>${options}</select></label>
          <label>Tu correo<input name="email" type="email" required autocomplete="email" maxlength="200" /></label>
          <label>Cuéntanos qué pasa<textarea name="message" required minlength="10" maxlength="4000" rows="5"></textarea></label>
          <label class="hp" aria-hidden="true">No llenar<input name="website" tabindex="-1" autocomplete="off" /></label>
          <p class="muted small">Usamos tu correo solo para responderte. Lo borramos un año después de cerrar la consulta.</p>
          <button type="submit">Enviar a soporte</button>
          <p id="contact-result" role="status" aria-live="polite"></p>
        </form>`
      : `<p>Escríbenos desde la app: <b>Ajustes › Acerca de Presence › Centro de ayuda › Escribir a soporte</b>.</p>`;

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Ayuda de Presence · Preguntas frecuentes y soporte</title>
    <meta name="description" content="Respuestas sobre el mapa, la ubicación en tiempo real, los círculos, los chats, los avisos y la privacidad de Presence, y contacto con soporte." />
    <link rel="canonical" href="${PAGE_URL}" />
    <meta name="theme-color" content="#4f46e5" />
    <meta property="og:site_name" content="Presence" />
    <meta property="og:title" content="Ayuda de Presence" />
    <meta property="og:description" content="Respuestas a las dudas más comunes de Presence y contacto con soporte." />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="es_LA" />
    <meta property="og:url" content="${PAGE_URL}" />
    <meta property="og:image" content="${SITE_URL}img/og.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" href="../img/logo.webp" type="image/webp" />
    <link rel="apple-touch-icon" href="../brand/logo-email.png" />
    <script type="application/ld+json">${helpJsonLd(articles)}</script>
    <link rel="preload" href="../fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />
    ${THEME_BOOT}
    <link rel="stylesheet" href="../presence.css" />
    <link rel="stylesheet" href="../site.css" />
  </head>
  <body>
    <a class="skip" href="#contenido">Saltar al contenido</a>
    ${siteHeader('../', 'ayuda')}

    <main id="contenido" class="wrap help-page">
      <div class="help-grid">
        <aside class="help-side">
          <p class="eyebrow">Centro de ayuda</p>
          <h1>¿En qué te ayudamos?</h1>
          <input id="search" class="search" type="search" placeholder="Busca tu duda" aria-label="Buscar en la ayuda" />
          <nav class="topic-nav" aria-label="Temas">${nav}</nav>
        </aside>
        <div class="help-main">
          <p id="no-results" class="card" hidden>Sin resultados. Prueba otras palabras o escríbenos abajo.</p>
${sections}
          <section class="card" id="contacto" aria-labelledby="h-contacto">
            <h2 id="h-contacto">¿Sigues con dudas?</h2>
            <p>${escapeHtml(promise)} Si algo no funciona, mira antes el <a href="../estado/">estado del servicio</a>.</p>
            ${form}
            <p>También puedes escribirnos a <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>.</p>
          </section>
        </div>
      </div>
    </main>

    ${siteFooter('../')}
    <script src="../releases.js"></script>
    <script src="../presence.js"></script>
    <script src="help.js"></script>
  </body>
</html>
`;
}

const SCRIPT = `// Search and contact form for the public help center. Generated by scripts/build-help.mjs.
(function () {
  var input = document.getElementById('search');
  var faqs = Array.prototype.slice.call(document.querySelectorAll('.faq'));
  var topics = Array.prototype.slice.call(document.querySelectorAll('.topic'));
  var none = document.getElementById('no-results');
  function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, ''); }
  input.addEventListener('input', function () {
    var words = norm(input.value).split(/\\s+/).filter(Boolean);
    var shown = 0;
    faqs.forEach(function (f) {
      var text = norm(f.getAttribute('data-search'));
      var hit = words.every(function (w) { return text.indexOf(w) >= 0; });
      f.hidden = !hit;
      if (hit) shown++;
      if (words.length && hit) f.open = true;
    });
    topics.forEach(function (t) { t.hidden = !t.querySelector('.faq:not([hidden])'); });
    none.hidden = shown > 0;
  });
  // Opening a question closes the one that was open, with a soft animation.
  function smoothAccordion(list, bodySel) {
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function run(d, opening) {
      var body = d.querySelector(bodySel);
      if (d._anim) d._anim.cancel();
      d._closing = false;
      if (!body || calm || !body.animate) {
        d.open = opening;
        return;
      }
      if (opening) d.open = true;
      else if (!d.open) return;
      var cs = getComputedStyle(body);
      var full = {
        height: cs.height,
        paddingTop: cs.paddingTop,
        paddingBottom: cs.paddingBottom,
        opacity: 1,
      };
      var none = { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 };
      body.style.overflow = 'hidden';
      d._closing = !opening;
      var anim = body.animate(opening ? [none, full] : [full, none], {
        duration: opening ? 380 : 300,
        easing: 'cubic-bezier(0.32, 0.72, 0.24, 1)',
      });
      d._anim = anim;
      anim.onfinish = function () {
        body.style.overflow = '';
        d._anim = null;
        d._closing = false;
        if (!opening) d.open = false;
      };
      anim.oncancel = function () {
        body.style.overflow = '';
      };
    }
    list.forEach(function (d) {
      var summary = d.querySelector('summary');
      if (!summary) return;
      summary.addEventListener('click', function (e) {
        e.preventDefault();
        var opening = !d.open || d._closing;
        if (opening) {
          list.forEach(function (o) {
            if (o !== d && o.open) run(o, false);
          });
        }
        run(d, opening);
      });
    });
  }
  smoothAccordion(faqs, '.faq-body');
  if (location.hash) {
    var target = document.getElementById(location.hash.slice(1));
    if (target && target.tagName === 'DETAILS') target.open = true;
  }

  var form = document.getElementById('contact');
  if (!form) return;
  var result = document.getElementById('contact-result');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = new FormData(form);
    var button = form.querySelector('button');
    // Bots fill every field; people never see this one.
    if (data.get('website')) { result.textContent = 'Recibido. Te escribimos pronto.'; form.reset(); return; }
    button.disabled = true;
    result.textContent = 'Enviando…';
    fetch(form.getAttribute('data-url') + '/rest/v1/rpc/create_support_ticket', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: form.getAttribute('data-key'),
        Authorization: 'Bearer ' + form.getAttribute('data-key'),
      },
      body: JSON.stringify({
        category: data.get('category'),
        message: String(data.get('message') || '').trim(),
        frequency: null,
        contact_email: String(data.get('email') || '').trim(),
        device: { platform: 'web', user_agent: navigator.userAgent, locale: navigator.language },
        channel: 'web',
      }),
    })
      .then(function (r) {
        return r.json().then(function (body) { return { ok: r.ok, body: body }; });
      })
      .then(function (r) {
        if (!r.ok) throw new Error((r.body && r.body.message) || 'error');
        var row = Array.isArray(r.body) ? r.body[0] : r.body;
        result.textContent = 'Recibimos tu consulta #' + row.number + '. Te respondemos por correo.';
        form.reset();
      })
      .catch(function (err) {
        var msg = String(err && err.message);
        result.textContent = /too_many|limit/i.test(msg)
          ? 'Recibimos muchas consultas. Intenta en una hora.'
          : 'No se pudo enviar. Revisa tu correo e intenta de nuevo.';
      })
      .finally(function () { button.disabled = false; });
  });
})();
`;

async function main() {
  const out = process.argv[2] ?? join(root, 'site', 'ayuda');
  const { ARTICLES, HELP_TOPICS, SUPPORT_PROMISE } = await import(
    join(root, 'src', 'features', 'help', 'articles.ts')
  );
  const html = renderPage({
    topics: HELP_TOPICS,
    articles: ARTICLES,
    promise: SUPPORT_PROMISE,
    supabaseUrl: process.env.SUPABASE_URL ?? '',
    supabaseKey: process.env.SUPABASE_KEY ?? '',
  });
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'help.js'), SCRIPT);
  // Style sheets and scripts carry the hash of their bytes, so no visitor gets an old copy.
  writeFileSync(join(out, 'index.html'), syncRefs(html, 'site/ayuda/index.html'));
  console.log(`Help center: ${ARTICLES.length} articles -> ${out}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
