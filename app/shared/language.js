// The site's language: English, or Telugish (Telugu written in English letters, mixed with the
// English tech words people actually use, e.g. "Rover ki commands ivvu, tarvata Run nokku").
//
//   chosenLanguage()                 'en' or 'te'
//   chooseLanguage('te')             switch, remember it, and tell every open page
//   translator({ en: {…}, te: {…} }) → t('key'): the words for that key in the chosen language
//   wordsInChosenLanguage({ en, te })  one pair of words in the chosen language
//   noteInChosenLanguage(note)       the note with its Telugish title, description and text, if it has them
//
// The switch is in the top bar (app/start-the-app.js). The choice is remembered in this browser, and
// announced as 'kv-lang-changed' so open pages can draw themselves again.

import { readFromThisBrowser, writeToThisBrowser, announce } from './browser-words.js';

const SAVED_AS = 'knowverse.lang';

export const LANGUAGES = [
  { id: 'en', label: 'EN', name: 'English', html: 'en' },
  { id: 'te', label: 'Telugish', name: 'Telugu in English letters', html: 'te-Latn' },
];
const isALanguage = (id) => LANGUAGES.some((language) => language.id === id);

let chosen = isALanguage(readFromThisBrowser(SAVED_AS)) ? readFromThisBrowser(SAVED_AS) : 'en';

export const chosenLanguage = () => chosen;

/** The language's tag for the page's `lang` attribute (Telugish is Telugu written in Latin letters). */
export const languageTagFor = (id = chosen) => LANGUAGES.find((language) => language.id === id)?.html || 'en';

/** Switch to another language, remember it, and tell every open page. */
export function chooseLanguage(id) {
  if (id === chosen || !isALanguage(id)) return;
  chosen = id;
  writeToThisBrowser(SAVED_AS, id);
  announce('kv-lang-changed', { lang: chosen });
}

/**
 * A way to look up words in a { en: {…}, te: {…} } table: t('key'). A word missing in Telugish
 * falls back to English. An entry can be a function, for words with numbers in them:
 * t('levelsLeft', 3).
 */
export function translator(table) {
  return (key, ...numbers) => {
    const words = table[chosen]?.[key] ?? table.en[key];
    return typeof words === 'function' ? words(...numbers) : words ?? key;
  };
}

/** One pair of words in the chosen language: { en: 'Hello', te: 'Namaskaram' } → 'Hello'. Plain text stays as it is. */
export const wordsInChosenLanguage = (pair, language = chosen) => (pair && typeof pair === 'object' && 'en' in pair ? pair[language] ?? pair.en : pair);

/** The note in the chosen language: its Telugish title, description and text when it has them. */
export function noteInChosenLanguage(note, language = chosen) {
  if (!note || language !== 'te' || !note.te) return note;
  return { ...note, title: note.te.title || note.title, description: note.te.description || note.description, body: note.te.body || note.body, lang: language };
}
