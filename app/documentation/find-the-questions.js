// A way to the questions of a page, so readers find the Q&A without being told about it: a button at
// the end of the article. It brings the side panel's Q&A tab forward (note-side-panel.js).

import { findOnPage, hasLook, putTheCursorIn, playTheLookAgain } from '../shared/browser-words.js';
import { make, makeIcon } from '../shared/page-pieces.js';
import { translator } from '../shared/language.js';
import { page, togglePane } from './what-the-page-shows.js';

const WORDS = {
  en: { questionsHere: (n) => `${n} question${n === 1 ? '' : 's'} on this page` },
  te: { questionsHere: (n) => `Ee page lo ${n} question${n === 1 ? '' : 's'}` },
};

/** Show the side panel (if it was hidden) with its Q&A tab in front. */
function bringTheQuestionsForward() {
  if (hasLook(page.root, 'ctx-collapsed')) togglePane('ctx-collapsed', 'ctxCollapsed');
  page.showTheQuestionsTab?.();
  const questions = findOnPage('#doc-context .qa-pane', page.root);
  if (!questions) return;
  playTheLookAgain(questions, 'qa-noticed');
  putTheCursorIn(findOnPage('.qa-ask', questions));
}

/** The button at the end of the article (wide screens; small ones have the questions right there). */
export function theQuestionsButton(howMany) {
  if (!howMany) return null;
  const say = translator(WORDS);
  return make('button', { type: 'button', class: 'qa-find', onclick: bringTheQuestionsForward },
    makeIcon('message'), make('span', {}, say('questionsHere', howMany)), make('span', { 'aria-hidden': 'true' }, '→'));
}

