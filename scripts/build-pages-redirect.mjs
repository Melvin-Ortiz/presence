// The old copy of the site on GitHub Pages (melvin-ortiz.github.io/presence) only forwards visitors
// to https://getpresenceapp.com, keeping the path, the query and the hash, so links shared before
// the move (install pages, help articles, live location links) still open, and no page there offers
// installers from GitHub. GitHub Pages answers every unknown path with 404.html, so one page in two
// places covers the whole old site.
//
//   node scripts/build-pages-redirect.mjs [out-dir]   (default: pages-redirect)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const NEW_SITE = 'https://getpresenceapp.com';
export const OLD_BASE = '/presence';

export function redirectPage() {
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>Presence se mudó a getpresenceapp.com</title>
    <link rel="canonical" href="${NEW_SITE}/" />
    <script>
      (function (l) {
        var p = l.pathname.indexOf('${OLD_BASE}') === 0 ? l.pathname.slice(${OLD_BASE.length}) : l.pathname;
        l.replace('${NEW_SITE}' + (p || '/') + l.search + l.hash);
      })(location);
    </script>
    <noscript><meta http-equiv="refresh" content="0; url=${NEW_SITE}/" /></noscript>
  </head>
  <body>
    <p>Presence ahora está en <a href="${NEW_SITE}/">getpresenceapp.com</a>.</p>
  </body>
</html>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = process.argv[2] ?? 'pages-redirect';
  mkdirSync(out, { recursive: true });
  for (const name of ['index.html', '404.html']) writeFileSync(join(out, name), redirectPage());
  console.log(`Wrote ${out}/index.html and ${out}/404.html`);
}
