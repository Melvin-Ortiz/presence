// Smaller copies of each art piece, for screens that show it smaller than its full size. Phones and
// small slots then download only the pixels they can display, and nothing looks different: every
// copy is a lossless WebP of the original scaled down with Lanczos (the browser picks a copy at
// least as large as the slot on screen, in device pixels, so it never enlarges one).
//
// A copy is kept only when it is clearly lighter than the next larger file; for pieces that are
// already compressed, a lossless copy is often heavier than the original, and then none is made.
//
//   node scripts/site-art-sizes.mjs   (then node scripts/site-assets.mjs && npx prettier --write site)
//
// Only widths a real screen would pick are made: from the slot's "smallest" width on screen (CSS px
// at 1x, in art.json) up to just under the original, or up to what covers its "largest" width at 3x. It writes site/img/art/<name>-<width>w.webp
// and lists the widths of each piece in art.json ("lightWidths", "darkWidths"); copies of a piece
// that no longer pay off are deleted.
import { existsSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { sizedPath } from './site-assets.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(root, 'site');
const ART_FILE = join(site, 'art.json');

/** Widths worth offering: small slots on phones up to the hero on a tablet. */
export const LADDER = [160, 240, 320, 480, 640, 800, 960];
/** Images outside art.json with a copy for the header; site-chrome.mjs names it in their srcset. */
export const LOGOS = ['img/logo.webp', 'img/logo-dark.webp'];
/** A copy must weigh less than this share of the next larger file to be worth a request. */
export const MIN_SAVING = 0.8;

const strip = (url) => url.replace(/\?v=[0-9a-f]*$/, '');

/** Widths for a slot drawn between `smallest` and `largest` CSS px wide (on screens up to 3x). */
export function usefulWidths(width, smallest = 0, largest = Infinity) {
  const fits = LADDER.filter((x) => x < width * 0.85 && x >= smallest);
  // Above the first width that covers the slot at 3x, no screen picks a copy.
  const cover = fits.find((x) => x >= largest * 3);
  return cover === undefined ? fits : fits.filter((x) => x <= cover);
}

async function copiesOf(path, smallest, largest, ladder) {
  const file = join(site, strip(path));
  const bytes = readFileSync(file);
  const { width } = await sharp(bytes).metadata();
  const widths = ladder || usefulWidths(width, smallest, largest);
  const kept = [];
  let larger = bytes.length;
  for (const w of [...widths].reverse()) {
    const out = await sharp(bytes)
      .resize({ width: w, kernel: 'lanczos3' })
      .webp({ lossless: true, effort: 6, exact: false })
      .toBuffer();
    if (out.length >= larger * MIN_SAVING) continue;
    writeFileSync(join(site, sizedPath(path, w)), out);
    kept.unshift(w);
    larger = out.length;
  }
  // Copies left from an earlier run that this one did not keep.
  const base = posix.basename(strip(path), '.webp');
  const dir = dirname(file);
  for (const name of readdirSync(dir)) {
    const m = name.match(/^(.*)-(\d+)w\.webp$/);
    if (m && m[1] === base && !kept.includes(Number(m[2]))) unlinkSync(join(dir, name));
  }
  return kept;
}

async function main() {
  const manifest = JSON.parse(readFileSync(ART_FILE, 'utf8'));
  for (const [name, slot] of Object.entries(manifest.slots || {})) {
    for (const theme of ['light', 'dark']) {
      const key = `${theme}Widths`;
      const path = slot[theme];
      if (!path || !existsSync(join(site, strip(path)))) {
        delete slot[key];
        continue;
      }
      const widths =
        theme === 'dark' && path === slot.light
          ? slot.lightWidths
          : await copiesOf(path, slot.smallest, slot.largest);
      if (widths && widths.length) slot[key] = widths;
      else delete slot[key];
      console.log(
        `${name} ${theme}: ${widths && widths.length ? widths.join(', ') : 'full size only'}`,
      );
    }
  }
  // The logo of the shared header (46 px; the footer's 72 px takes the original at 2x).
  for (const path of LOGOS) {
    const kept = await copiesOf(path, 0, 0, [96]);
    console.log(`${path}: ${kept.join(', ') || 'full size only'}`);
  }
  writeFileSync(ART_FILE, JSON.stringify(manifest, null, 2) + '\n');
  console.log('Now run: node scripts/site-assets.mjs && npx prettier --write site');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
