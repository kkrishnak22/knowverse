// Checks a Telugish line (the caption, in English letters) against the Telugu-script line the voice
// reads, before anything is recorded (docs/telugu-style-guide.md, "Checks").
//   1. Both lines have the same number of words.
//   2. An English word from the word list (word-list.tsv) has exactly its agreed Telugu spelling.
//   3. Any other word, read back in English letters, sounds like its caption word; a word that does
//      not is either misspelt in Telugu or an English word missing from the word list.
//   4. Every Telugu word is a real one: found in the Telugu Wikipedia word list (built once on this
//      computer into .telugu-words/, see docs/telugu-style-guide.md) or confirmed in spoken-words.tsv.
//      Without that list on this computer, this step is skipped.
// It gives back the problems in plain words; an empty list means the line is fine.

import { readFileSync, existsSync } from 'node:fs';
import { readTeluguInEnglishLetters } from './read-telugu-in-english-letters.mjs';

const WORD_LIST_FILE = new URL('./word-list.tsv', import.meta.url);
const SPOKEN_WORDS_FILE = new URL('./spoken-words.tsv', import.meta.url);
const WIKIPEDIA_WORDS_FILE = new URL('../../.telugu-words/wikipedia-words.tsv', import.meta.url);
const firstColumnOf = (text) => text.split(/\r?\n/).filter((line) => line.trim() && !line.startsWith('#')).map((line) => line.split('\t')[0].trim());

/** Every Telugu word known to be real (Wikipedia's and the confirmed spoken ones), or null when the Wikipedia list is not on this computer. */
export function readTheRealTeluguWords() {
  if (!existsSync(WIKIPEDIA_WORDS_FILE)) return null;
  return new Set([...firstColumnOf(readFileSync(WIKIPEDIA_WORDS_FILE, 'utf8')), ...firstColumnOf(readFileSync(SPOKEN_WORDS_FILE, 'utf8'))]);
}

/** The word list: caption word → { telugu, note }. */
export function readTheWordList(text = readFileSync(WORD_LIST_FILE, 'utf8')) {
  const list = new Map();
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [caption, telugu, note = ''] = line.split('\t');
    list.set(caption.trim().toLowerCase(), { telugu: telugu.trim(), note: note.trim() });
  }
  return list;
}

const withoutPunctuation = (word) => word.replace(/[.,?!:;“”"‘’()]/g, '').replace(/^'+|'+$/g, '');

/** A rough sound of a word, so spelling habits do not count: "veelainantha" and "vIlainaMta" sound alike. */
export function soundOf(word) {
  let sound = word.toLowerCase().replace(/[^a-z]/g, '');
  for (const [from, to] of [['chh', 'c'], ['ch', 'c'], ['th', 't'], ['dh', 'd'], ['sh', 's'], ['kh', 'k'], ['gh', 'g'], ['ph', 'p'], ['bh', 'b'], ['jh', 'j'],
    ['f', 'p'], ['w', 'v'], ['z', 'j'], ['q', 'k'], ['x', 'ks'], ['ee', 'i'], ['oo', 'u'], ['aa', 'a'], ['h', ''], ['y', ''], ['m', 'n']]) {
    sound = sound.split(from).join(to);
  }
  return sound.replace(/(.)\1+/g, '$1');
}

function lettersApart(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[b.length];
}

/** Do two spellings sound like the same word? A short word may differ by one letter, a long one by a quarter. */
export const soundAlike = (captionWord, readBack) => {
  const a = soundOf(captionWord);
  const b = soundOf(readBack);
  return lettersApart(a, b) <= Math.max(1, Math.floor(Math.max(a.length, b.length) / 4));
};

/** The problems with one line, in plain words (empty when it is fine). */
export function problemsWithTheLine(telugish, telugu, wordList = readTheWordList(), realWords = null) {
  const captionWords = telugish.trim().split(/\s+/);
  const teluguWords = telugu.trim().split(/\s+/);
  if (captionWords.length !== teluguWords.length) {
    return [`the caption has ${captionWords.length} words but the Telugu has ${teluguWords.length}`];
  }
  const problems = [];
  captionWords.forEach((captionWord, i) => {
    const caption = withoutPunctuation(captionWord).toLowerCase();
    const spelt = withoutPunctuation(teluguWords[i]);
    const readBack = readTeluguInEnglishLetters(spelt);
    const agreed = wordList.get(caption);
    if (agreed && agreed.telugu !== spelt) {
      problems.push(`“${caption}” is spelt ${spelt} (${readBack}); the word list says ${agreed.telugu} (${readTeluguInEnglishLetters(agreed.telugu)})`);
    } else if (!agreed && !soundAlike(caption, readBack)) {
      problems.push(`“${caption}” is spelt ${spelt}, which reads “${readBack}”: a Telugu spelling slip, or an English word to add to the word list`);
    } else if (!agreed && realWords && !realWords.has(spelt.replace(/\u200c/g, ''))) {
      problems.push(`“${caption}” (${spelt}) is not a Telugu word we know: check its spelling, or confirm it in tools/telugu/spoken-words.tsv`);
    }
  });
  return problems;
}
