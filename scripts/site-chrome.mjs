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

// Both themes' logos are in the page and CSS shows one: lazy keeps the hidden one from loading with
// the page (presence.js fetches it later, when the page is idle, so a theme change shows it at once).
// The 96 px copies (scripts/site-art-sizes.mjs) serve the 46 px header logo up to 2x screens.
function logo(base, size) {
  const img = (cls, name) =>
    `<img class="${cls}" src="${base}img/${name}.webp" srcset="${base}img/${name}-96w.webp 96w, ${base}img/${name}.webp 256w" sizes="${size}px" alt="Logo de Presence" width="${size}" height="${size}" loading="lazy" />`;
  return `${img('logo-light', 'logo')}
          ${img('logo-dark', 'logo-dark')}`;
}

/** @param {string} base path to the site root ('' or '../'); @param {string} current page key */
export function siteHeader(base, current = '') {
  const home = base || './';
  const cur = (key) => (key === current ? ' aria-current="page"' : '');
  return `<header class="site-header" data-header>
      <div class="in">
        <a class="logo" href="${home}">
          ${logo(base, 46)}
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
            <a class="btn primary" href="${base}instalar/#android" aria-label="Descargar para Android">${FOOT_ICON.android}Android</a>
            <a class="btn" href="${base}instalar/#iphone" aria-label="Instalar en iPhone">${FOOT_ICON.apple}iPhone</a>
          </div>
        </nav>
        <div class="head-actions">
          <a class="ver-chip" href="${base}instalar/" data-version-chip hidden></a>
          <button class="icon-btn theme-btn" type="button" data-theme-toggle aria-label="Cambiar el tema">
            ${ICON.sun}
            ${ICON.moon}
          </button>
          <a class="btn primary sm head-cta" href="${base}instalar/" aria-label="Descargar">${ICON.down}<span>Descargar</span></a>
          <button class="icon-btn menu-btn" type="button" aria-controls="menu" aria-expanded="false" aria-label="Abrir el menú">
            ${ICON.menu}
          </button>
        </div>
      </div>
    </header>`;
}

const FOOT_ICON = {
  rocket:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4.5c2.6-1.3 4.6-1.3 5.2-.7.6.6.6 2.6-.7 5.2l-5.2 5.2-3.8-3.8z" /><path d="M10 8.8 6.6 8.2 4 10.8l3.6 1M15.2 14l.6 3.4-2.6 2.6-1-3.6M9 15c-1.7.4-2.8 1.6-3.2 3.8 2.2-.4 3.4-1.5 3.8-3.2" /><circle cx="15.6" cy="8.4" r="1.3" /></svg>',
  headset:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 14v-2.5a7.5 7.5 0 0 1 15 0V14" /><rect x="3.5" y="13" width="4" height="6" rx="1.8" /><rect x="16.5" y="13" width="4" height="6" rx="1.8" /><path d="M18.5 19c0 1.4-1.6 2.2-4 2.2h-1.5" /></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" /></svg>',
  android:
    '<svg class="fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 8.6a5.9 5.9 0 0 0-11 0zM8.2 3.4l1.3 1.9M15.8 3.4l-1.3 1.9" class="ln" /><path d="M6.4 9.4h11.2v7.2a1.4 1.4 0 0 1-1.4 1.4h-.9v2.6a1.2 1.2 0 0 1-2.4 0V18h-1.8v2.6a1.2 1.2 0 0 1-2.4 0V18h-.9a1.4 1.4 0 0 1-1.4-1.4zM3.6 10.2a1.2 1.2 0 0 1 2.4 0v5a1.2 1.2 0 0 1-2.4 0zM18 10.2a1.2 1.2 0 0 1 2.4 0v5a1.2 1.2 0 0 1-2.4 0z" /></svg>',
  apple:
    '<svg class="fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" /></svg>',
  shield:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="sh" d="M12 2.8 19.4 6v5.6c0 4.6-3.1 8.4-7.4 9.8-4.3-1.4-7.4-5.2-7.4-9.8V6z" /><path class="ck" d="m8.6 12.2 2.4 2.4 4.4-4.8" /></svg>',
};

// A location pin standing on a platform, drawn in code so it follows the theme.
const FOOT_ART = `<svg class="foot-pin" viewBox="0 0 360 250" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="fp-body" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="var(--fp-a)" />
              <stop offset="1" stop-color="var(--fp-b)" />
            </linearGradient>
            <linearGradient id="fp-disc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="var(--fp-disc-a)" />
              <stop offset="1" stop-color="var(--fp-disc-b)" />
            </linearGradient>
            <radialGradient id="fp-core" cx=".5" cy=".4" r=".7">
              <stop offset="0" stop-color="#fff" />
              <stop offset="1" stop-color="var(--fp-core)" />
            </radialGradient>
          </defs>
          <path class="fp-land l1" d="M20 168c10-14 34-18 46-8 9 8 2 22-12 26-16 5-44 4-34-18z" />
          <path class="fp-land l2" d="M298 150c14-10 38-8 46 6 6 12-6 24-24 24-20 0-38-14-22-30z" />
          <ellipse class="fp-ring r3" cx="180" cy="182" rx="168" ry="58" />
          <ellipse class="fp-ring r2" cx="180" cy="182" rx="128" ry="44" />
          <ellipse class="fp-edge" cx="180" cy="190" rx="86" ry="30" />
          <ellipse cx="180" cy="182" rx="86" ry="30" fill="url(#fp-disc)" />
          <ellipse class="fp-ring r1" cx="180" cy="182" rx="62" ry="21" />
          <ellipse class="fp-shadow" cx="180" cy="184" rx="30" ry="9" />
          <g class="fp-float">
            <path d="M180 28c-31 0-55 23-55 53 0 38 41 74 55 96 14-22 55-58 55-96 0-30-24-53-55-53z" fill="url(#fp-body)" />
            <path class="fp-hi" d="M146 62c8-16 24-25 42-24-16 4-28 14-34 30-3 8-9 8-8-6z" />
            <circle cx="180" cy="80" r="21" fill="url(#fp-core)" />
            <circle class="fp-hole" cx="180" cy="80" r="11" />
          </g>
          <circle class="fp-orb o1" cx="62" cy="108" r="8" />
          <circle class="fp-orb o2" cx="318" cy="92" r="10" />
          <circle class="fp-orb o3" cx="276" cy="52" r="4.5" />
        </svg>`;

/** @param {string} base path to the site root ('' or '../') */
export function siteFooter(base) {
  const home = base || './';
  return `<footer class="site-footer">
      <div class="in">
        <div class="foot-grid">
          <div class="foot-brand">
            <a class="logo" href="${home}">
              ${logo(base, 72)}
              <span>Presence</span>
            </a>
            <p>La app gratis para ver en tiempo real dónde están tu familia y tus amigos. Sin anuncios y sin vender tus datos.</p>
            <div class="foot-dl">
              <a class="btn primary" href="${base}instalar/#android">${FOOT_ICON.android}Android</a>
              <a class="btn" href="${base}instalar/#iphone">${FOOT_ICON.apple}iPhone</a>
            </div>
          </div>
          <div class="foot-col">
            <span class="foot-ico">${FOOT_ICON.rocket}</span>
            <h2>Producto</h2>
            <ul>
              <li><a href="${home}#como-funciona">Cómo funciona</a></li>
              <li><a href="${home}#privacidad">Privacidad</a></li>
              <li><a href="${base}instalar/">Instalar</a></li>
            </ul>
          </div>
          <div class="foot-col">
            <span class="foot-ico">${FOOT_ICON.headset}</span>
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
            <span class="foot-ico">${FOOT_ICON.down}</span>
            <h2>Descargas</h2>
            <ul>
              <li><a href="${base}instalar/#android">Android (APK)</a></li>
              <li><a href="${base}instalar/#iphone">iPhone (IPA)</a></li>
              <li><a href="${base}ayuda/">Problemas al instalar</a></li>
            </ul>
          </div>
          <div class="foot-art" data-foot-art="footer-pin" data-art-base="${base}">
            ${FOOT_ART}
          </div>
        </div>
        <div class="foot-bar">
          <p class="legal">
            © 2026 Quisoft One. Todos los derechos reservados.
            <a href="${base}legal/privacidad/">Privacidad</a> ·
            <a href="${base}legal/terminos/">Términos</a> ·
            <a href="${base}legal/">Legal</a>
          </p>
          <p class="foot-priv">${FOOT_ICON.shield}<span>Tu privacidad, nuestra prioridad</span></p>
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
      <div class="foot-fx" aria-hidden="true"></div>
      <div class="foot-waves" aria-hidden="true">
        <svg class="fwv f1" viewBox="0 0 2880 120" preserveAspectRatio="none" focusable="false">
          <defs><path id="fwt" d="M0 58C240 8 480 104 720 58S1200 108 1440 58V120H0Z" /></defs>
          <use href="#fwt" x="0" /><use href="#fwt" x="1440" />
        </svg>
        <svg class="fwv f2" viewBox="0 0 2880 120" preserveAspectRatio="none" focusable="false">
          <use href="#fwt" x="-520" y="14" /><use href="#fwt" x="920" y="14" /><use href="#fwt" x="2360" y="14" />
        </svg>
        <svg class="fwv f3" viewBox="0 0 2880 120" preserveAspectRatio="none" focusable="false">
          <use href="#fwt" x="-980" y="34" /><use href="#fwt" x="460" y="34" /><use href="#fwt" x="1900" y="34" />
        </svg>
      </div>
      <div class="foot-dots" aria-hidden="true"></div>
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
  { file: 'site/ver/index.html', base: '../', current: 'ver' },
  { file: 'site/unirme/index.html', base: '../', current: 'unirme' },
  // Error pages are served at whatever address failed, so their links start at the site root.
  { file: 'site/404.html', base: '/', current: 'error' },
  { file: 'site/403.html', base: '/', current: 'error' },
  { file: 'site/500.html', base: '/', current: 'error' },
  { file: 'site/503.html', base: '/', current: 'error' },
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
