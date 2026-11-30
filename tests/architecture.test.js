// The structure, enforced. docs/ARCHITECTURE.md describes the layers; these tests keep them true:
//   1. every relative import (static or dynamic) points at a file that exists, so a moved or
//      renamed file can never ship a broken page (there is no build step to catch it);
//   2. each layer imports only the layers it is allowed to, so the code stays easy to change;
//   3. nothing imports the entry point (js/app.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative, sep } from 'node:path';

const ROOT = resolve('.');
const files = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? files(p) : p.endsWith('.js') || p.endsWith('.mjs') ? [p] : [];
});
const rel = (p) => relative(ROOT, p).split(sep).join('/');

/** Relative import specifiers in a file: `from '…'`, `import '…'` and `import('…')` with a literal. */
function importsOf(file) {
  const src = readFileSync(file, 'utf8');
  return [...src.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|^\s*import\s*)['"](\.{1,2}\/[^'"]+)['"]/gm)].map((m) => m[1]);
}

const jsFiles = files('js');
const allFiles = [...jsFiles, ...files('tests'), ...files('scripts')];

test('every relative import points at a file that exists', () => {
  const broken = [];
  for (const f of allFiles) {
    for (const spec of importsOf(f)) {
      const target = resolve(dirname(f), spec.split('?')[0]);
      if (!existsSync(target)) broken.push(`${rel(f)} → ${spec}`);
    }
  }
  assert.deepEqual(broken, []);
});

// Which layer a file belongs to (by folder), and which layers each may import.
const layerOf = (p) => {
  const r = rel(p);
  if (r === 'js/app.js') return 'app';
  if (r.startsWith('vendor/')) return 'vendor';
  const m = r.match(/^js\/([^/]+)\//);
  return m ? m[1] : 'other';
};
const ALLOWED = {
  data: [],
  core: ['core'],
  engine: ['engine', 'vendor'],
  services: ['core', 'vendor'],
  overlays: ['core', 'data'],
  kit: ['kit', 'core', 'engine', 'data', 'overlays', 'vendor'],
  views: ['views', 'core', 'engine', 'data', 'overlays', 'services', 'kit'],
  devtools: ['devtools', 'core', 'engine', 'kit'],
};

test('each layer imports only what it is allowed to', () => {
  const wrong = [];
  for (const f of jsFiles) {
    const from = layerOf(f);
    if (from === 'app' || !ALLOWED[from]) continue;
    for (const spec of importsOf(f)) {
      const to = layerOf(resolve(dirname(f), spec.split('?')[0]));
      if (to !== from && !ALLOWED[from].includes(to)) wrong.push(`${rel(f)} (${from}) → ${spec} (${to})`);
    }
  }
  assert.deepEqual(wrong, [], 'see the layer table in docs/ARCHITECTURE.md');
});

test('every file in js/ belongs to a known layer', () => {
  const stray = jsFiles.filter((f) => !['app', ...Object.keys(ALLOWED)].includes(layerOf(f))).map(rel);
  assert.deepEqual(stray, [], 'put new files in one of the layer folders');
});

test('nothing imports the entry point', () => {
  const app = resolve('js/app.js');
  const offenders = jsFiles.filter((f) => importsOf(f).some((s) => resolve(dirname(f), s) === app)).map(rel);
  assert.deepEqual(offenders, []);
});
