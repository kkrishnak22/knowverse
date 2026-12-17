// The lesson's settings, opened by the gear in its bar like a video player's: how fast the voice
// speaks (0.75× to 2×, the pitch stays the same) and which language it speaks (English or Telugu).
// They open as a row inside the bar, not a menu over the box, and the choice is remembered in this
// browser for the next lesson.

import { make } from '../../shared/page-pieces.js';
import { switchLook, setSetting } from '../../shared/browser-words.js';
import { readRememberedChoices, rememberChoices } from '../../shared/saved-in-this-browser.js';
import { chosenLanguage } from '../../shared/language.js';

export const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
export const VOICE_LANGUAGES = ['en', 'te'];

/**
 * The speed and voice language chosen last time in this browser. The voice follows the site's language
 * (EN or Telugish at the top of the page) unless the student picked another voice while the site was in
 * the language it is in now: switching the site to Telugish always brings the Telugu voice.
 */
export function rememberedLessonChoices() {
  const saved = readRememberedChoices();
  const pickedUnderThisSiteLanguage = VOICE_LANGUAGES.includes(saved.lessonVoice) && saved.lessonVoiceSite === chosenLanguage();
  return {
    speed: SPEEDS.includes(saved.lessonSpeed) ? saved.lessonSpeed : 1,
    voice: pickedUnderThisSiteLanguage ? saved.lessonVoice : (chosenLanguage() === 'te' ? 'te' : 'en'),
  };
}

/** Remember a voice language picked anywhere (the gear, the EN / TE button), with the site language it was picked under. */
export const rememberTheVoice = (language) => rememberChoices({ lessonVoice: language, lessonVoiceSite: chosenLanguage() });

/** A group of choices in a row, one of them picked. */
function choiceGroup({ label, choices, nameOf, picked, whenPicked }) {
  const buttons = choices.map((choice) => make('button', { type: 'button', class: 'kvc-lesson-choice', onclick: () => pick(choice) }, nameOf(choice)));
  function show(chosen) {
    choices.forEach((choice, at) => {
      switchLook(buttons[at], 'is-chosen', choice === chosen);
      setSetting(buttons[at], 'aria-pressed', String(choice === chosen));
    });
  }
  function pick(choice) {
    show(choice);
    whenPicked(choice);
  }
  show(picked);
  return make('div', { class: 'kvc-lesson-choices', role: 'group', 'aria-label': label }, make('span', { class: 'kvc-lesson-choices-name' }, label), buttons);
}

/** Make the row. `when.speed(times)` and `when.voice(language)` are told about a new pick. Gives back { row, flip() }. */
export function makeTheLessonSettings({ t, chosen, when }) {
  const row = make('div', { class: 'kvc-lesson-settings', role: 'group', 'aria-label': t('settings') },
    choiceGroup({ label: t('speed'), choices: SPEEDS, nameOf: (times) => (times === 1 ? t('normalSpeed') : `${times}×`), picked: chosen.speed,
      whenPicked: (times) => { rememberChoices({ lessonSpeed: times }); when.speed(times); } }),
    choiceGroup({ label: t('voiceLanguage'), choices: VOICE_LANGUAGES, nameOf: (language) => t('languageNames')[language], picked: chosen.voice,
      whenPicked: (language) => { rememberTheVoice(language); when.voice(language); } }));
  let isOpen = false;
  return {
    row,
    flip() {
      isOpen = !isOpen;
      switchLook(row, 'is-open', isOpen);
      return isOpen;
    },
  };
}
