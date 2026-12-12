// The guides to the code stay true: docs/where-things-are.md (screen by screen) and the
// start-here.md notes inside the big folders. A path they name must exist, and every folder they
// are meant to cover must be listed, so a moved or added folder makes the check fail.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

const GUIDE = 'docs/where-things-are.md';
const START_HERE = ['app/learn', 'app/lesson-blocks', 'app/shared', 'app/notes', 'app/lesson-blocks/rover-game'];
const looksLikeAPath = (text) => !/[<>*\s]/.test(text) && /\.(js|css|md|json)$|\/$/.test(text);
const pathsIn = (text) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1]).filter(looksLikeAPath);
const foldersIn = (dir) => readdirSync(dir).filter((name) => statSync(join(dir, name)).isDirectory());

test('every path the screen-by-screen guide names exists', () => {
  const missing = pathsIn(readFileSync(GUIDE, 'utf8')).filter((path) => /^(app|notes|tools|tests|docs|media|outside-libraries)\//.test(path) && !existsSync(path));
  assert.deepEqual(missing, []);
});

test('the guide lists every folder of the site', () => {
  const guide = readFileSync(GUIDE, 'utf8');
  const folders = [...foldersIn('app').map((f) => `app/${f}/`), ...foldersIn('app/lesson-blocks').map((f) => `app/lesson-blocks/${f}/`)];
  assert.deepEqual(folders.filter((folder) => !guide.includes(folder)), []);
});

test('each start-here note exists, names only real files, and lists every folder beside it', () => {
  const problems = [];
  for (const dir of START_HERE) {
    const note = join(dir, 'start-here.md');
    if (!existsSync(note)) {
      problems.push(`${note} is missing`);
      continue;
    }
    const text = readFileSync(note, 'utf8');
    for (const path of pathsIn(text)) {
      const where = /^(docs|tests|tools|notes|app)\//.test(path) ? path : resolve(dir, path);
      if (!existsSync(where) && !existsSync(resolve(dirname(note), '..', path))) problems.push(`${note} names ${path}, which does not exist`);
    }
    for (const folder of foldersIn(dir)) if (!text.includes(`${folder}/`)) problems.push(`${note} does not list ${folder}/`);
  }
  assert.deepEqual(problems, []);
});
