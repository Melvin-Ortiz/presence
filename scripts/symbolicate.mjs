#!/usr/bin/env node
// Turns a minified stack trace from the metrics dashboard back into file:line.
//
//   node scripts/symbolicate.mjs <release> <android|ios> [stack.txt]
//
// <release> is the commit the error reports (first characters are enough to find the run).
// The source maps are the private artifact "sourcemaps-<commit>" kept 90 days by the
// EAS Update workflow; the GitHub CLI downloads it. Reads the stack from the file or stdin.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [release, platform, file] = process.argv.slice(2);
if (!release || !['android', 'ios'].includes(platform ?? '')) {
  console.error('Uso: node scripts/symbolicate.mjs <release> <android|ios> [stack.txt]');
  process.exit(1);
}

let sha = release;
if (sha.length < 40) {
  sha = execFileSync('git', ['rev-parse', release], { encoding: 'utf8' }).trim();
}

const dir = mkdtempSync(join(tmpdir(), 'presence-maps-'));
const download = spawnSync('gh', ['run', 'download', '-n', `sourcemaps-${sha}`, '-D', dir], {
  stdio: 'inherit',
});
if (download.status !== 0) {
  console.error(`No encontré el artefacto sourcemaps-${sha} (¿más de 90 días o build local?).`);
  process.exit(1);
}

// The workflow keeps dist's layout: _expo/static/js/<platform>/entry-<hash>.(hbc|js).map
const folder = join(dir, '_expo', 'static', 'js', platform);
const map = existsSync(folder) ? readdirSync(folder).find((f) => f.endsWith('.map')) : undefined;
if (!map) {
  console.error(`No hay mapa de ${platform} en ${dir}.`);
  process.exit(1);
}

const stack = file && existsSync(file) ? readFileSync(file, 'utf8') : readFileSync(0, 'utf8');
const result = spawnSync('npx', ['metro-symbolicate', join(folder, map)], {
  input: stack,
  encoding: 'utf8',
});
process.stdout.write(result.stdout || result.stderr);
process.exit(result.status ?? 0);
