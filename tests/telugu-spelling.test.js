// Every film's Telugish lines match the Telugu-script lines its voice reads: the same words, the word
// list's spelling for every English word, and a Telugu spelling that sounds like its caption
// (tools/telugu/compare-telugish-with-telugu.mjs, docs/telugu-style-guide.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { problemsWithTheLine, readTheWordList, readTheRealTeluguWords, soundAlike } from '../tools/telugu/compare-telugish-with-telugu.mjs';
import { readTeluguInEnglishLetters } from '../tools/telugu/read-telugu-in-english-letters.mjs';

const FILMS = 'app/lesson-blocks/played-film/films/';
const wordList = readTheWordList();
const realWords = readTheRealTeluguWords();   // null where the Wikipedia list was never built (see the style guide)

test('Telugu script reads back in English letters', () => {
  assert.equal(readTeluguInEnglishLetters('ఇన్‌స్టెన్స్ అంటే ఇది.'), 'insTens amTe idi.');
  assert.equal(readTeluguInEnglishLetters('చూద్దాం'), 'chooddaam');
});

test('the check catches a wrong spelling, a wrong word and a missing English word', () => {
  assert.equal(problemsWithTheLine('instance ki', 'ఇన్‌స్టాన్స్ కి').length, 1);
  assert.equal(problemsWithTheLine('vaallu raayaru', 'వాళ్ళు రాస్తారు').length, 1);
  assert.equal(problemsWithTheLine('customer tho', 'కస్టమర్ తో').length, 1);
  assert.equal(problemsWithTheLine('two words', 'ఒకటే').length, 1);
  assert.ok(soundAlike('veelainantha', 'veelainamta'));
});

test('a Telugu word must be a real one when the Wikipedia list is here', { skip: !realWords }, () => {
  assert.equal(problemsWithTheLine('meeru vellandi', 'మీరు వెళ్ళండీఈ', wordList, realWords).length, 1);
  assert.deepEqual(problemsWithTheLine('meeru', 'మీరు', wordList, realWords), []);
});

test('the word list has one spelling per word, all in Telugu script', () => {
  for (const [word, { telugu }] of readTheWordList()) assert.match(telugu, /^[ఀ-౿‌‍]+$/, `“${word}”`);
});

for (const film of readdirSync(FILMS)) {
  const file = `${FILMS}${film}/beats-telugish.js`;
  if (!existsSync(file)) continue;
  test(`${film}: every Telugish line matches the Telugu the voice reads`, async () => {
    const { TELUGISH_BEATS } = await import(pathToFileURL(file).href);
    TELUGISH_BEATS.forEach((beat, b) => assert.deepEqual(problemsWithTheLine(beat.te, beat.say, wordList, realWords), [], `part ${b + 1}`));
  });
}

for (const film of readdirSync(FILMS)) {
  const file = `${FILMS}${film}/moments-telugish.js`;
  if (!existsSync(file)) continue;
  test(`${film}: every look-closer moment's Telugish matches the Telugu the voice reads`, async () => {
    const { TELUGISH_MOMENTS } = await import(pathToFileURL(file).href);
    for (const moment of TELUGISH_MOMENTS) assert.deepEqual(problemsWithTheLine(moment.te, moment.say, wordList, realWords), [], `moment ${moment.id}`);
  });
}
