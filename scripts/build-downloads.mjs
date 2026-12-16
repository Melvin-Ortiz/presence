// Writes site/downloads.json: which installer files the Instalar page offers. Run by
// .github/workflows/pages.yml before publishing site/, so the browser never calls GitHub.
//
//   GITHUB_REPOSITORY=owner/repo [GITHUB_TOKEN=…] [DOWNLOAD_BASE_URL=https://…/] \
//     node scripts/build-downloads.mjs [outFile]
//
// The files come from the latest release. When DOWNLOAD_BASE_URL is set, each file is expected at
// <base><file name> (the day the installers move to another host, only this variable changes).
// If the release cannot be read, an empty file is written and the page shows the buttons as not
// available yet instead of failing the whole deploy.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] ?? join(root, 'site', 'downloads.json');
const repo = process.env.GITHUB_REPOSITORY ?? 'Melvin-Ortiz/presence';
const token = process.env.GITHUB_TOKEN;
const base = process.env.DOWNLOAD_BASE_URL;

/** Picks the installer of one kind from the release assets. */
export function pick(assets, ext, baseUrl) {
  const a = (assets ?? []).find((x) => x.name.toLowerCase().endsWith(ext));
  if (!a) return null;
  return {
    name: a.name,
    size: a.size,
    url: baseUrl ? new URL(a.name, baseUrl).href : a.browser_download_url,
  };
}

export function toDownloads(release, baseUrl) {
  if (!release?.tag_name) return {};
  return {
    version: release.tag_name.replace(/^v/, ''),
    published_at: release.published_at ?? null,
    apk: pick(release.assets, '.apk', baseUrl),
    ipa: pick(release.assets, '.ipa', baseUrl),
  };
}

async function main() {
  let data = {};
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: {
        Accept: 'application/vnd.github+json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) throw new Error(`GitHub ${res.status}`);
    data = toDownloads(await res.json(), base);
  } catch (err) {
    console.error(`downloads: ${err.message}; writing an empty file`);
  }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(data, null, 2) + '\n');
  console.log(`Downloads ready in ${out}${data.version ? ` (v${data.version})` : ' (empty)'}`);
}

import { pathToFileURL } from 'node:url';
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
