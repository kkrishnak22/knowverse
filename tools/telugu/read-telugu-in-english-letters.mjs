// Reads Telugu script back in plain English letters ("ఇన్‌స్టెన్స్ అంటే ఇది" → "insTens anTe idi"),
// so a Telugish caption and the Telugu-script line the voice reads can be compared word by word
// (compare-telugish-with-telugu.mjs). It follows the letters, not a dictionary: a long vowel is
// doubled (aa, ee, oo), a hard consonant is a capital letter (T, D, N, L, Sh), the rest is plain.

const VOWELS = { 'అ': 'a', 'ఆ': 'aa', 'ఇ': 'i', 'ఈ': 'ee', 'ఉ': 'u', 'ఊ': 'oo', 'ఋ': 'ru', 'ఎ': 'e', 'ఏ': 'e', 'ఐ': 'ai', 'ఒ': 'o', 'ఓ': 'o', 'ఔ': 'au' };
const VOWEL_SIGNS = { 'ా': 'aa', 'ి': 'i', 'ీ': 'ee', 'ు': 'u', 'ూ': 'oo', 'ృ': 'ru', 'ె': 'e', 'ే': 'e', 'ై': 'ai', 'ొ': 'o', 'ో': 'o', 'ౌ': 'au' };
const CONSONANTS = {
  'క': 'k', 'ఖ': 'kh', 'గ': 'g', 'ఘ': 'gh', 'ఙ': 'n', 'చ': 'ch', 'ఛ': 'chh', 'జ': 'j', 'ఝ': 'jh', 'ఞ': 'n',
  'ట': 'T', 'ఠ': 'Th', 'డ': 'D', 'ఢ': 'Dh', 'ణ': 'N', 'త': 't', 'థ': 'th', 'ద': 'd', 'ధ': 'dh', 'న': 'n',
  'ప': 'p', 'ఫ': 'ph', 'బ': 'b', 'భ': 'bh', 'మ': 'm', 'య': 'y', 'ర': 'r', 'ఱ': 'r', 'ల': 'l', 'ళ': 'L',
  'వ': 'v', 'శ': 'sh', 'ష': 'Sh', 'స': 's', 'హ': 'h', 'ౘ': 'ts', 'ౙ': 'dz',
};
const MARKS = { 'ం': 'm', 'ః': 'h', 'ఁ': 'n' };
const NO_VOWEL = '్';
const INVISIBLE = /[​-‍⁠﻿]/g;

/** The Telugu script in `text`, read out in English letters; anything that is not Telugu stays as it is. */
export function readTeluguInEnglishLetters(text) {
  const letters = [...text.normalize('NFC').replace(INVISIBLE, '')];
  let read = '';
  for (let i = 0; i < letters.length; i++) {
    const letter = letters[i];
    const next = letters[i + 1];
    if (CONSONANTS[letter]) {
      read += CONSONANTS[letter];
      if (next === NO_VOWEL) i++;
      else if (VOWEL_SIGNS[next]) { read += VOWEL_SIGNS[next]; i++; }
      else read += 'a';
    } else read += VOWELS[letter] ?? MARKS[letter] ?? VOWEL_SIGNS[letter] ?? letter;
  }
  return read;
}
