// docs/every-address.md lists every address the site answers to, so a developer can find a page or a
// developer tool without reading the code. These tests keep it true: a page added to PAGES, or a
// ?word the app starts reading, must be written there too.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const theAddressPage = readFileSync('docs/every-address.md', 'utf8');
const theStartOfTheApp = readFileSync('app/start-the-app.js', 'utf8');

function pageNamesInTheCode() {
  const thePagesList = theStartOfTheApp.match(/const PAGES = \{([\s\S]*?)\n\};/);
  assert.ok(thePagesList, 'app/start-the-app.js has a "const PAGES = { … };" list');
  return [...thePagesList[1].matchAll(/^\s*(?:'([^']*)'|([a-z-]+))\s*:/gm)].map((found) => found[1] ?? found[2]);
}

function addressWordsInTheCode() {
  const words = new Set();
  for (const found of theStartOfTheApp.matchAll(/options\.has\('([a-z-]+)'\)/g)) words.add(found[1]);
  const theWordList = theStartOfTheApp.match(/\[((?:'[a-z-]+',?\s*)+)\]\.some\(\(word\) => options\.has\(word\)\)/);
  if (theWordList) for (const found of theWordList[1].matchAll(/'([a-z-]+)'/g)) words.add(found[1]);
  return [...words];
}

test('every page in PAGES is written in docs/every-address.md', () => {
  const names = pageNamesInTheCode();
  assert.ok(names.length > 3, 'found the page names');
  const missing = names.filter((name) => !theAddressPage.includes(name === '' ? '`#/`' : `\`#/${name}`));
  assert.deepEqual(missing, [], `docs/every-address.md does not list: ${missing.map((name) => `#/${name}`).join(', ')}`);
});

test('every ?word the app reads is written in docs/every-address.md', () => {
  const words = addressWordsInTheCode();
  assert.ok(words.includes('voice'), 'found the address words');
  const missing = words.filter((word) => !theAddressPage.includes(`\`?${word}\``));
  assert.deepEqual(missing, [], `docs/every-address.md does not list: ${missing.map((word) => `?${word}`).join(', ')}`);
});
