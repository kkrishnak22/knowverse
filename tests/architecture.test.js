// The structure, enforced. docs/how-the-code-is-organised.md describes the layers; these tests keep them true:
//   1. every relative import (static or dynamic) points at a file that exists, so a moved or
//      renamed file can never ship a broken page (there is no build step to catch it);
//   2. each layer imports only the layers it is allowed to, so the code stays easy to change;
//   3. nothing imports the entry point (app/start-the-app.js);
//   4. every name a file imports is really exported by the file it names (a wrong name stops the
//      whole page in the browser, and nothing else catches it).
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

const jsFiles = files('app');
const allFiles = [...jsFiles, ...files('tests'), ...files('tools')];

test('the site imports its own files by relative path only (a bare name never loads in the browser)', () => {
  const bare = [];
  for (const f of jsFiles) {
    for (const m of readFileSync(f, 'utf8').matchAll(/(?:from\s*|import\s*\(\s*|^\s*import\s*)['"]([^'"]+)['"]/gm)) if (!m[1].startsWith('.')) bare.push(`${rel(f)} → ${m[1]}`);
  }
  assert.deepEqual(bare, []);
});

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

/** The names a file exports (or null when it re-exports everything from another file). */
function exportsOf(file) {
  const src = readFileSync(file, 'utf8');
  if (/^export \*/m.test(src)) return null;
  const names = new Set();
  for (const m of src.matchAll(/^export (?:default )?(?:async )?(?:function\*?|const|let|var|class) ([\w$]+)/gm)) names.add(m[1]);
  for (const m of src.matchAll(/^export \{([^}]*)\}/gm)) for (const part of m[1].split(',')) part.trim() && names.add(part.trim().split(/\s+as\s+/).pop());
  return names;
}

/** Each name a file takes from another file: static `import { a, b as c }`, and the dynamic
 *  forms the site uses: `const { a } = await import(…)`, `import(…).then(({ a }) …)` and
 *  `import(…).then((code) => code.a …)`. */
function namedImportsOf(file) {
  const src = readFileSync(file, 'utf8');
  const found = [];
  const names = (list) => list.split(',').map((part) => part.trim().split(/\s+as\s+|\s*:\s*/)[0]).filter(Boolean);
  for (const m of src.matchAll(/\bimport\s*\{([^}]*)\}\s*from\s*['"](\.{1,2}\/[^'"]+)['"]/g)) found.push(...names(m[1]).map((name) => [name, m[2]]));
  for (const m of src.matchAll(/\{([^{};=()]*)\}\s*=\s*await\s+import\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)) found.push(...names(m[1]).map((name) => [name, m[2]]));
  for (const m of src.matchAll(/import\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)\.then\(\(\{([^{};=()]*)\}\)/g)) found.push(...names(m[2]).map((name) => [name, m[1]]));
  for (const m of src.matchAll(/import\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)\.then\(\((\w+)\)\s*=>([^\n]*)/g)) {
    for (const use of m[3].matchAll(new RegExp(`\\b${m[2]}\\.([\\w$]+)`, 'g'))) found.push([use[1], m[1]]);
  }
  return found;
}

test('every address built from a file (new URL(…, import.meta.url)) or the page (./media/…) points at something that exists', () => {
  const broken = [];
  for (const f of jsFiles) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/new URL\(\s*['"`](\.{1,2}\/[^'"`$]*)/g)) {
      if (!existsSync(resolve(dirname(f), m[1]))) broken.push(`${rel(f)} → ${m[1]}`);
    }
    for (const m of src.matchAll(/['"`]\.\/(media\/[^'"`$]+)/g)) if (!existsSync(resolve(ROOT, m[1]))) broken.push(`${rel(f)} → ./${m[1]}`);
  }
  assert.deepEqual(broken, []);
});

test('every imported name is really exported by its file', () => {
  const missing = [];
  for (const f of allFiles) {
    for (const [name, spec] of namedImportsOf(f)) {
      const target = resolve(dirname(f), spec.split('?')[0]);
      if (!existsSync(target) || name === 'default') continue;
      const exported = exportsOf(target);
      if (exported && !exported.has(name)) missing.push(`${rel(f)}: ${name} is not exported by ${spec}`);
    }
  }
  assert.deepEqual(missing, []);
});

// Which area of app/ a file belongs to (its first folder), and what each area may use.
// Areas are what the site does (learn, knowledge-graph, lesson-blocks …), plus shared/ (used by
// everything) and notes/ (reading and showing notes). docs/how-the-code-is-organised.md explains it.
const relInApp = (p) => rel(p).replace(/^app\//, '');
const areaOf = (p) => {
  const r = rel(p);
  if (r === 'app/start-the-app.js') return 'start';
  if (r.startsWith('outside-libraries/')) return 'outside';
  const m = r.match(/^app\/([^/]+)\//);
  return m ? m[1] : 'other';
};
const FEATURES = ['home-multiverse', 'knowledge-graph', 'documentation', 'ai-note-writer', 'search', 'learn', 'lesson-blocks'];
const ALLOWED = {
  shared: ['shared', 'outside'],
  notes: ['notes', 'shared', 'outside'],
  ...Object.fromEntries(FEATURES.map((feature) => [feature, [...FEATURES, 'notes', 'shared', 'outside']])),
  'developer-tools': ['developer-tools', ...FEATURES, 'notes', 'shared', 'outside'],
};
/** The file another feature may use: one at the top of the feature's folder, or a part's main file (its name is its folder's). */
const isAMainFile = (p) => {
  const parts = relInApp(p).split('/');
  return parts.length === 2 || (parts.length === 3 && parts[2] === `${parts[1]}.js`);
};

test('each area uses only what it may, and another feature only through its main file', () => {
  const wrong = [];
  for (const f of jsFiles) {
    const from = areaOf(f);
    if (from === 'start') continue;
    for (const spec of importsOf(f)) {
      const target = resolve(dirname(f), spec.split('?')[0]);
      const to = areaOf(target);
      if (to === from) continue;
      if (!ALLOWED[from]?.includes(to)) wrong.push(`${rel(f)} (${from}) → ${spec} (${to})`);
      else if (FEATURES.includes(to) && from !== 'developer-tools' && !isAMainFile(target)) wrong.push(`${rel(f)} reaches inside ${to}: ${spec}`);
    }
  }
  assert.deepEqual(wrong, [], 'see docs/how-the-code-is-organised.md');
});

test('every file in app/ belongs to a known area', () => {
  const stray = jsFiles.filter((f) => !['start', ...Object.keys(ALLOWED)].includes(areaOf(f))).map(rel);
  assert.deepEqual(stray, [], 'put new files in one of the area folders');
});

test('every file and folder name is lowercase with dashes', () => {
  const badly = [...jsFiles, ...files('tests'), ...files('tools')].map(rel).filter((p) => p.split('/').some((part) => !/^[a-z0-9][a-z0-9.-]*$/.test(part)));
  assert.deepEqual(badly, []);
});

test('nothing imports the entry point', () => {
  const app = resolve('app/start-the-app.js');
  const offenders = jsFiles.filter((f) => importsOf(f).some((s) => resolve(dirname(f), s) === app)).map(rel);
  assert.deepEqual(offenders, []);
});

// Motion that asks the browser for frames itself runs faster on a 120 Hz screen and keeps going in a
// hidden tab. It uses frameLoop or playOverTime (app/shared/motion/) instead. The three older files
// only fade a panel in; the list may only shrink.
const MAY_ASK_FOR_FRAMES = ['app/shared/screen-words.js', 'app/notes/quick-look-panel.js', 'app/notes/underlined-words.js', 'app/shared/tooltips.js'];
test('nothing asks the browser for animation frames itself', () => {
  const asking = files('app')
    .map((path) => path.replaceAll('\\', '/'))
    .filter((path) => path.endsWith('.js') && !path.startsWith('app/developer-tools/') && !MAY_ASK_FOR_FRAMES.includes(path))
    .filter((path) => /\brequestAnimationFrame\(/.test(readFileSync(path, 'utf8')));
  assert.deepEqual(asking, []);
});
