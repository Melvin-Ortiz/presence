// The parts every public page shares: the theme boot script, the header and the footer.
// site/index.html, site/instalar/ and site/estado/ hold a copy between marker comments; the help
// center (scripts/build-help.mjs) renders them directly.
//
//   node scripts/site-chrome.mjs          rewrite the copies in the static pages
//   node scripts/site-chrome.mjs --check  fail if a copy is out of date (CI runs the test)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const RELEASES = 'https://github.com/Melvin-Ortiz/presence/releases';

// Runs in <head> before the page paints, so the chosen theme never flashes.
export const THEME_BOOT = `<script>
      (function (d) {
        d.classList.add('js');
        var t = null;
        try {
          t = localStorage.getItem('presence-theme');
        } catch (e) {}
        if (t !== 'light' && t !== 'dark')
          t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        d.setAttribute('data-theme', t);
      })(document.documentElement);
    </script>`;

const ICON = {
  sun: '<svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" /></svg>',
  moon: '<svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" /></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="l1" d="M4 7h16" /><path class="l2" d="M4 12h16" /><path class="l3" d="M4 17h16" /></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" /></svg>',
  up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6.5 11.5 12 6l5.5 5.5" /></svg>',
  system:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="12" rx="2" /><path d="M9 20h6M12 16.5V20" /></svg>',
};

function logo(base, size) {
  return `<img class="logo-light" src="${base}img/logo.webp" alt="" width="${size}" height="${size}" />
          <img class="logo-dark" src="${base}img/logo-dark.webp" alt="" width="${size}" height="${size}" />`;
}

/** @param {string} base path to the site root ('' or '../'); @param {string} current page key */
export function siteHeader(base, current = '') {
  const home = base || './';
  const cur = (key) => (key === current ? ' aria-current="page"' : '');
  return `<header class="site-header" data-header>
      <div class="in">
        <a class="logo" href="${home}">
          ${logo(base, 34)}
          <span>Presence</span>
        </a>
        <nav class="main-nav" id="menu" aria-label="Principal">
          <a href="${home}#como-funciona" data-spy="como-funciona">Cómo funciona</a>
          <a href="${home}#privacidad" data-spy="privacidad">Privacidad</a>
          <a href="${base}instalar/"${cur('instalar')}>Instalar</a>
          <a href="${base}ayuda/"${cur('ayuda')}>Ayuda</a>
          <a href="${base}estado/"${cur('estado')}>Estado</a>
          <span class="nav-ink" aria-hidden="true"></span>
          <div class="menu-extra">
            <a class="btn primary" data-dl="apk" href="${RELEASES}/latest">Descargar para Android</a>
            <a class="btn" href="${base}instalar/#iphone">Instalar en iPhone</a>
          </div>
        </nav>
        <div class="head-actions">
          <a class="ver-chip" href="${RELEASES}" data-version-chip hidden></a>
          <button class="icon-btn theme-btn" type="button" data-theme-toggle aria-label="Cambiar el tema">
            ${ICON.sun}
            ${ICON.moon}
          </button>
          <a class="btn primary sm head-cta" href="${base}instalar/">${ICON.down}<span>Descargar</span></a>
          <button class="icon-btn menu-btn" type="button" aria-controls="menu" aria-expanded="false" aria-label="Abrir el menú">
            ${ICON.menu}
          </button>
        </div>
      </div>
    </header>`;
}

/** @param {string} base path to the site root ('' or '../') */
export function siteFooter(base) {
  const home = base || './';
  return `<footer class="site-footer">
      <div class="in">
        <div class="foot-grid">
          <div class="foot-brand">
            <a class="logo" href="${home}">
              ${logo(base, 40)}
              <span>Presence</span>
            </a>
            <p>Tu círculo, en el mapa. Gratis, sin anuncios y sin vender tus datos.</p>
            <div class="foot-dl">
              <a class="btn primary sm" data-dl="apk" href="${RELEASES}/latest">Android</a>
              <a class="btn sm" href="${base}instalar/#iphone">iPhone</a>
            </div>
          </div>
          <div class="foot-col">
            <h2>Producto</h2>
            <ul>
              <li><a href="${home}#como-funciona">Cómo funciona</a></li>
              <li><a href="${home}#privacidad">Privacidad</a></li>
              <li><a href="${base}instalar/">Instalar</a></li>
            </ul>
          </div>
          <div class="foot-col">
            <h2>Soporte</h2>
            <ul>
              <li><a href="${base}ayuda/">Centro de ayuda</a></li>
              <li><a href="${base}ayuda/#contacto">Escribir a soporte</a></li>
              <li>
                <a class="status-link" href="${base}estado/" data-status-link>
                  <i class="status-dot" aria-hidden="true"></i><span>Estado del servicio</span>
                </a>
              </li>
            </ul>
          </div>
          <div class="foot-col">
            <h2>Descargas</h2>
            <ul>
              <li><a data-dl="apk" href="${RELEASES}/latest">Android (APK)</a></li>
              <li><a data-dl="ipa" href="${RELEASES}/latest">iPhone (IPA)</a></li>
              <li><a href="${RELEASES}">Todas las versiones</a></li>
            </ul>
          </div>
        </div>
        <div class="foot-bar">
          <p class="legal">© 2026 Quisoft One. Todos los derechos reservados.</p>
          <div class="theme-seg" role="radiogroup" aria-label="Tema" data-theme-seg>
            <button type="button" role="radio" data-set-theme="system" aria-checked="false">
              ${ICON.system}<span>Sistema</span>
            </button>
            <button type="button" role="radio" data-set-theme="light" aria-checked="false">
              ${ICON.sun}<span>Claro</span>
            </button>
            <button type="button" role="radio" data-set-theme="dark" aria-checked="false">
              ${ICON.moon}<span>Oscuro</span>
            </button>
          </div>
          <a class="foot-top" href="#top">Volver arriba ${ICON.up}</a>
        </div>
      </div>
      <p class="wordmark" aria-hidden="true">Presence</p>
    </footer>
    <a class="to-top" href="#top" aria-label="Volver arriba" data-to-top>
      <svg class="ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" /><circle class="ring-fill" cx="24" cy="24" r="22" /></svg>
      ${ICON.up}
    </a>`;
}

// The static pages and what each one passes.
export const PAGES = [
  { file: 'site/index.html', base: '', current: 'inicio' },
  { file: 'site/instalar/index.html', base: '../', current: 'instalar' },
  { file: 'site/estado/index.html', base: '../', current: 'estado' },
];

const BLOCKS = [
  ['theme-boot', () => THEME_BOOT],
  ['site-header', (p) => siteHeader(p.base, p.current)],
  ['site-footer', (p) => siteFooter(p.base)],
];

/** Replaces each marked block in html; throws if a marker is missing. */
export function syncChrome(html, page) {
  let out = html;
  for (const [name, render] of BLOCKS) {
    const re = new RegExp(`(<!-- ${name} -->)[\\s\\S]*?(\\s*<!-- /${name} -->)`);
    if (!re.test(out)) throw new Error(`${page.file}: missing <!-- ${name} --> block`);
    out = out.replace(re, (_, open, close) => `${open}\n    ${render(page)}${close}`);
  }
  return out;
}

export const squash = (s) => s.replace(/\s+/g, '');

async function main() {
  const check = process.argv.includes('--check');
  let stale = 0;
  for (const page of PAGES) {
    const path = join(root, page.file);
    const html = readFileSync(path, 'utf8');
    const next = syncChrome(html, page);
    // Prettier reflows the copies, so compare without whitespace.
    if (squash(next) === squash(html)) continue;
    stale++;
    if (check) console.error(`${page.file} is out of date: run node scripts/site-chrome.mjs`);
    else writeFileSync(path, next);
  }
  if (check && stale) process.exit(1);
  if (!check && stale) console.log(`Updated ${stale} page(s). Now run: npx prettier --write site`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
