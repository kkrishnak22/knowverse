// Readable code, enforced (docs/code-rules.md, "Readable code"):
//   1. a file in app/ stays under FILE_MAX lines (word tables in CONTENT are exempt);
//   2. a function's own code stays under FN_MAX lines. Own code means the lines of the function
//      minus the functions written inside it, so a mount() made of small named helpers is fine,
//      and one long block of logic is not.
// The files and functions that were already too big when the rule arrived are listed in
// TOO_BIG_FILES and TOO_BIG_FNS with their size then. They may shrink but never grow, and once one
// is under the limit it must come off the list (so the list only ever gets shorter).
//
// Functions are found by their first line (`function x(`, `const x = (…) => {`, `x(…) {` in a
// class or object) and end at the first `}` back at the same indent: this relies on the code
// being formatted the way the rest of the project is.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const FILE_MAX = 300;
const FN_MAX = 60;

// Files that are only words or lists (rule 5: content apart from logic). Long is fine for those.
const CONTENT = new Set([
  'app/notes/word-meanings.js',
  'app/lesson-blocks/rover-game/game-words.js',
  'app/learn/learn-page-words.js',
  'app/learn/story-films/film-scripts.js',
  'app/lesson-blocks/cuboid-surface/cuboid-words.js',
]);

// Too big already on 2026-12-06. Shrink these when you work in them; never add to this list.
// (A few were raised by 1–8 lines when the old saved-settings file became four files: one import line became several.)
const TOO_BIG_FILES = {
};
const TOO_BIG_FNS = {
  'app/developer-tools/quality-audit.js run': 152,
  'app/developer-tools/film-shot-framer.js attach': 81,
  'app/developer-tools/scenarios/rover-game.js run': 196,
  'app/lesson-blocks/live-lab/live-lab.js openTheLab': 88,
  'app/lesson-blocks/instruction-cards-game/instruction-cards-game.js openTheRobotGame': 73,
  'app/lesson-blocks/rover-game/how-to-play-demo.js createDirector': 102,
  'app/lesson-blocks/rover-game/earth-and-mars-3d.js createSpace': 61,
  'app/lesson-blocks/rover-game/mars-ground-look.js terrainMaterial': 92,
  'app/lesson-blocks/rover-game/mars-rover-rocks-and-flag.js buildRover': 92,
  'app/lesson-blocks/rover-game/mars-scene-3d.js constructor': 136,
  'app/lesson-blocks/rover-game/mars-scene-motion.js _tick': 102,
  'app/lesson-blocks/rover-game/rover-game-words-on-screen.js renderStatic': 72,
  'app/lesson-blocks/rover-game/rover-game-controls.js renderControls': 77,
  'app/home-multiverse/multiverse-page.js galaxySprite': 64,
  'app/ai-note-writer/settings-window.js openSettings': 63,
};

const ROOT = resolve('.');
const rel = (p) => relative(ROOT, p).split(sep).join('/');
const files = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? files(p) : p.endsWith('.js') ? [p] : [];
});

const START = new RegExp([
  /^(\s*)(?:export\s+)?(?:default\s+)?(?:async\s+)?/.source,
  '(?:',
  /function\s*\*?\s*([\w$]*)\s*\(/.source, // function x(
  '|', /(?:const|let|var)\s+([\w$]+)\s*=\s*(?:async\s+)?(?:function\b|\([^)]*\)\s*=>|[\w$]+\s*=>)/.source, // const x = (…) =>
  '|', /(?:static\s+)?(?:get\s+|set\s+)?\*?([\w$]+)\s*\([^)]*\)\s*\{\s*$/.source, // x(…) {  (class or object method)
  '|', /([\w$]+)\s*:\s*(?:async\s+)?(?:function\b|\([^)]*\)\s*=>)/.source, // x: (…) =>
  ')',
].join(''));
const NOT_A_FUNCTION = /^\s*(?:if|else|for|while|switch|catch|return|do|try)\b/;

/** Every multi-line function in a source: { name, line, own } with own = lines not in a nested function. */
export function functionsIn(src) {
  const lines = src.split('\n');
  const found = [];
  lines.forEach((text, i) => {
    const m = text.match(START);
    if (!m || NOT_A_FUNCTION.test(text) || !/\{\s*(?:\/\/.*)?$/.test(text)) return;
    const indent = m[1].length;
    let end = i + 1;
    while (end < lines.length && !(/^\s*\}/.test(lines[end]) && lines[end].search(/\S/) === indent)) end++;
    if (end >= lines.length) return; // not closed at its indent: not formatted as we expect, skip it
    found.push({ name: m[2] || m[3] || m[4] || m[5] || '(anonymous)', line: i + 1, start: i, end, size: end - i + 1 });
  });
  for (const f of found) {
    // Direct children only: functions inside f that are not inside another child of f.
    const inside = found.filter((g) => g !== f && g.start > f.start && g.end <= f.end);
    const direct = inside.filter((g) => !inside.some((o) => o !== g && o.start < g.start && o.end >= g.end));
    f.own = f.size - direct.reduce((n, g) => n + g.size, 0);
  }
  return found.map(({ name, line, own }) => ({ name, line, own }));
}

const jsFiles = files('app').map((p) => ({ path: rel(p), src: readFileSync(p, 'utf8') }));

test('no file in app/ grows past the limit', () => {
  const problems = [];
  for (const { path, src } of jsFiles) {
    if (CONTENT.has(path)) continue;
    const n = src.split('\n').length;
    const known = TOO_BIG_FILES[path];
    if (known == null && n > FILE_MAX) problems.push(`${path}: ${n} lines (limit ${FILE_MAX}). Split it by job.`);
    else if (known != null && n > known) problems.push(`${path}: grew to ${n} lines (was ${known}, limit ${FILE_MAX}). Move the new code into a file of its own.`);
    else if (known != null && n <= FILE_MAX) problems.push(`${path}: now ${n} lines, under the limit. Take it off TOO_BIG_FILES in tests/size.test.js.`);
  }
  assert.deepEqual(problems, [], 'see "Readable code" in docs/code-rules.md');
});

test("no function's own code grows past the limit", () => {
  const problems = [];
  const seen = new Set();
  for (const { path, src } of jsFiles) {
    if (CONTENT.has(path)) continue;
    const counts = new Map(); // a Map: names like "constructor" must not hit Object.prototype
    for (const fn of functionsIn(src)) {
      const nth = (counts.get(fn.name) || 0) + 1;
      counts.set(fn.name, nth);
      const key = `${path} ${fn.name}${nth > 1 ? `#${nth}` : ''}`;
      seen.add(key);
      const known = TOO_BIG_FNS[key];
      const where = `${path}:${fn.line} ${fn.name}()`;
      if (known == null && fn.own > FN_MAX) problems.push(`${where}: ${fn.own} lines of its own (limit ${FN_MAX}). Pull pieces out into named functions.`);
      else if (known != null && fn.own > known) problems.push(`${where}: grew to ${fn.own} lines of its own (was ${known}). Put the new code in a named function.`);
      else if (known != null && fn.own <= FN_MAX) problems.push(`${where}: now ${fn.own} lines, under the limit. Take "${key}" off TOO_BIG_FNS in tests/size.test.js.`);
    }
  }
  for (const key of Object.keys(TOO_BIG_FNS)) if (!seen.has(key)) problems.push(`"${key}" is on TOO_BIG_FNS but no longer exists. Take it off.`);
  assert.deepEqual(problems, [], 'see "Readable code" in docs/code-rules.md');
});

test('the function finder counts own lines, not nested ones', () => {
  const src = [
    'export function mountX(el) {',
    '  const a = 1;',
    '  function helper() {',
    '    return a;',
    '  }',
    '  const go = (x) => {',
    '    if (x) {',
    '      helper();',
    '    }',
    '  };',
    '  return () => {};',
    '}',
  ].join('\n');
  const fns = functionsIn(src);
  assert.deepEqual(fns.map((f) => [f.name, f.own]), [['mountX', 4], ['helper', 3], ['go', 5]]);
});
