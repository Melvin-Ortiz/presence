// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// Regenerates THIRD_PARTY_NOTICES.md from package-lock.json and the license files in
// node_modules: every non-dev package, its version, license and full license text.
// Run after changing dependencies: node scripts/third-party-notices.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));

// Not npm packages, but used by the app and requiring attribution.
const SERVICES = [
  [
    'OpenStreetMap (datos del mapa)',
    'ODbL 1.0',
    '© OpenStreetMap contributors. https://www.openstreetmap.org/copyright',
  ],
  ['OpenFreeMap (teselas del mapa)', 'Servicio gratuito', 'https://openfreemap.org'],
  ['ntfy (avisos de mensajes)', 'Servicio gratuito', 'https://ntfy.sh'],
  [
    'emojibase-data (nombres y tonos de emojis, src/features/chat/emoji-data.json)',
    'MIT; datos de Unicode CLDR (Unicode License v3)',
    'https://emojibase.dev · https://cldr.unicode.org',
  ],
];

const LICENSE_FILE = /^(licen[sc]e|copying|notice)(\.|-|$)/i;

function licenseOf(meta) {
  const l = meta.license ?? meta.licenses;
  if (!l) return 'Desconocida';
  if (typeof l === 'string') return l;
  if (Array.isArray(l)) return l.map((x) => x.type ?? x).join(' OR ');
  return l.type ?? 'Desconocida';
}

function licenseText(dir) {
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir)
    .filter((f) => LICENSE_FILE.test(f))
    .sort();
  if (!files.length) return null;
  return files.map((f) => readFileSync(join(dir, f), 'utf8').trim()).join('\n\n');
}

const rows = [];
for (const [path, meta] of Object.entries(lock.packages)) {
  if (!path || meta.dev || meta.devOptional || meta.link) continue;
  const name = path.slice(path.lastIndexOf('node_modules/') + 'node_modules/'.length);
  rows.push({
    name,
    version: meta.version,
    license: licenseOf(meta),
    text: licenseText(join(root, path)),
  });
}
rows.sort(
  (a, b) => a.name.localeCompare(b.name) || String(a.version).localeCompare(String(b.version)),
);

// Packages with the same license text share one copy of it.
const texts = new Map();
for (const r of rows) {
  if (!r.text) continue;
  const key = r.text.replace(/\s+/g, ' ');
  if (!texts.has(key)) texts.set(key, { text: r.text, packages: [] });
  texts.get(key).packages.push(`${r.name}@${r.version}`);
}

const counts = new Map();
for (const r of rows) counts.set(r.license, (counts.get(r.license) ?? 0) + 1);

let out = `# Avisos de terceros

Presence es un producto de Quisoft One (© 2026 Quisoft One. Todos los derechos reservados).
Incluye componentes de terceros que se rigen por sus propias licencias, listadas abajo. Esas
licencias se aplican solo a esos componentes y no conceden ningún derecho sobre el resto de
Presence (ver LICENSE).

Archivo generado con \`node scripts/third-party-notices.mjs\` a partir de \`package-lock.json\`.
Cuando un paquete ofrece varias licencias a elegir (por ejemplo, "BSD-3-Clause OR GPL-2.0"),
Quisoft One lo usa bajo la licencia permisiva.

## Servicios y datos

| Servicio | Licencia o condiciones | Atribución |
|---|---|---|
${SERVICES.map((s) => `| ${s.join(' | ')} |`).join('\n')}

## Resumen por licencia

| Licencia | Paquetes |
|---|---|
${[...counts]
  .sort((a, b) => b[1] - a[1])
  .map(([l, n]) => `| ${l} | ${n} |`)
  .join('\n')}

## Paquetes

| Paquete | Versión | Licencia |
|---|---|---|
${rows.map((r) => `| ${r.name} | ${r.version} | ${r.license} |`).join('\n')}

## Textos de las licencias
`;
for (const { text, packages } of texts.values()) {
  out += `\n### ${packages.join(', ')}\n\n\`\`\`text\n${text.replace(/```/g, "'''")}\n\`\`\`\n`;
}
writeFileSync(join(root, 'THIRD_PARTY_NOTICES.md'), out);
console.log(`${rows.length} paquetes, ${texts.size} textos de licencia`);
