// Prepares the live location page (site/ver/) for publishing. Run by
// .github/workflows/pages.yml before uploading site/.
//
//   SUPABASE_URL=… SUPABASE_KEY=<publishable key> node scripts/build-live-page.mjs [outDir]
//
// Writes config.js with the publishable key (public by design: it ships inside the app and
// only lets the page call shared_location with a link token) and copies the app's dark map
// style so the page looks the same as the app at night.
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] ?? join(root, 'site', 'ver');
mkdirSync(out, { recursive: true });

const config = { url: process.env.SUPABASE_URL ?? '', key: process.env.SUPABASE_KEY ?? '' };
writeFileSync(join(out, 'config.js'), `window.PRESENCE_LIVE = ${JSON.stringify(config)};\n`);
copyFileSync(join(root, 'src', 'features', 'map', 'dark-style.json'), join(out, 'dark-style.json'));
console.log(
  `Live page ready in ${out}${config.url ? '' : ' (no Supabase config: page shows "not available")'}`,
);
