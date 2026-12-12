// The Q&A tab of the Documentation page's side panel (note-side-panel.js): the page in short, then
// the note's questions. Tap a question to see its answer; "Show all answers" opens every one, and
// "Hide answers" closes them so the reader can test themselves. Nothing is marked or scored.
// The questions come from the note's own "## Questions" section (app/notes/questions-in-a-note.js).

import { findAllOnPage, switchLook, hasLook, setSetting, setText } from '../shared/browser-words.js';
import { make } from '../shared/page-pieces.js';
import { noteInChosenLanguage, translator } from '../shared/language.js';
import { markdownToPage } from '../notes/markdown-to-page.js';
import { splitOffTheQuestions } from '../notes/questions-in-a-note.js';

const WORDS = {
  en: { inShort: 'In short', questions: 'Questions', showAll: 'Show all answers', hideAll: 'Hide answers', interview: 'Interview' },
  te: { inShort: 'Short ga', questions: 'Questions', showAll: 'Anni answers chupinchu', hideAll: 'Answers daachu', interview: 'Interview' },
};

/** The note's questions, in the chosen language: { inShort, questions }. */
export const questionsOfNote = (note) => splitOffTheQuestions(noteInChosenLanguage(note).body);

/** The Q&A tab's contents, or nothing when the note has no questions. */
export function makeTheQuestionsPane(note) {
  const { inShort, questions } = questionsOfNote(note);
  if (!questions.length) return null;
  const say = translator(WORDS);
  const items = questions.map((question, i) => oneQuestion(question, i === 0, say));
  const showOrHideAll = make('button', { type: 'button', class: 'qa-all' }, say('showAll'));
  const sayWhatTheButtonDoes = () => setText(showOrHideAll, items.every((item) => hasLook(item, 'open')) ? say('hideAll') : say('showAll'));
  showOrHideAll.onclick = () => {
    const openThemAll = !items.every((item) => hasLook(item, 'open'));
    items.forEach((item) => openOrClose(item, openThemAll));
    sayWhatTheButtonDoes();
  };
  for (const item of items) item.whenOpenedOrClosed = sayWhatTheButtonDoes;
  return make('div', { class: 'qa-pane' },
    inShort && make('div', { class: 'qa-in-short' },
      make('div', { class: 'qa-label' }, say('inShort')),
      make('div', { class: 'prose compact', html: markdownToPage(inShort).html })),
    make('div', { class: 'qa-head' }, make('span', {}, say('questions')), showOrHideAll),
    items,
  );
}

function oneQuestion(question, startsOpen, say) {
  const item = make('div', { class: 'qa-item' });
  const ask = make('button', { type: 'button', class: 'qa-ask', onclick: () => { openOrClose(item, !hasLook(item, 'open')); item.whenOpenedOrClosed?.(); } },
    make('span', {}, question.ask),
    make('span', { class: 'qa-sign', 'aria-hidden': 'true' }));
  item.append(ask, make('div', { class: 'qa-answer' },
    make('div', { class: 'prose compact', html: markdownToPage(question.answer).html }),
    question.interview && make('span', { class: 'qa-tag' }, say('interview'))));
  openOrClose(item, startsOpen);
  return item;
}

function openOrClose(item, open) {
  switchLook(item, 'open', open);
  for (const ask of findAllOnPage('.qa-ask', item)) setSetting(ask, 'aria-expanded', String(open));
}
