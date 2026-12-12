// Today's questions, on the Learn home (learn-page.js): questions from pages the reader has opened
// come back the next day and then later each time (app/notes/questions-that-come-back.js).
// A small card says how many are waiting; Start shows them one at a time, each with its answer.
// There is no marking, no score and no streak: Next moves on, "Ask me this one more often" brings a
// question back sooner, and "Open the page" goes to where it came from.

import { make, showInside, openAWindowOnTop } from '../../shared/page-pieces.js';
import { putInside, removeFromPage, changeTheAddress, letItBeUsed, setText } from '../../shared/browser-words.js';
import { translator, noteInChosenLanguage } from '../../shared/language.js';
import { library } from '../../notes/all-notes.js';
import { markdownToPage } from '../../notes/markdown-to-page.js';
import { splitOffTheQuestions } from '../../notes/questions-in-a-note.js';
import { questionsDueToday, seenToday, askMoreOften, forgetMissingQuestions, readSavedQuestions } from '../../notes/questions-that-come-back.js';
import { QUESTIONS_TODAY_WORDS } from './questions-today-words.js';

const say = translator(QUESTIONS_TODAY_WORDS);

/** The question itself, in the chosen language, or nothing when it is gone from its page.
 *  Questions come from every universe, not only the one shown, so look in all the notes. */
function theQuestion({ noteId, number }) {
  const note = library.allNotes.find((oneNote) => oneNote.id === noteId);
  const question = note && splitOffTheQuestions(noteInChosenLanguage(note).body).questions[number];
  return question && { ...question, noteId, number, pageTitle: noteInChosenLanguage(note).title };
}

/** Put the card on the Learn home. Gives back a function that takes it away again. */
export function openTodaysQuestions(where) {
  if (library.allNotes.length) forgetMissingQuestions((key) => Boolean(theQuestion(key))); // not before the notes have loaded
  const waiting = questionsDueToday().map(theQuestion).filter(Boolean);
  if (!waiting.length && !Object.keys(readSavedQuestions()).length) return () => {};
  let theWindow = null;
  const card = make('section', { class: 'qt-card', 'aria-label': say('title') },
    waiting.length
      ? [
          make('strong', {}, say('howMany', waiting.length)),
          make('span', { class: 'qt-minutes' }, say('minutes', Math.max(1, Math.round(waiting.length / 2)))),
          make('p', {}, say('mixed')),
          make('button', { type: 'button', class: 'btn primary', onclick: () => theWindow = goThroughThem(waiting, () => showInside(card, make('strong', {}, say('doneTitle')), make('p', {}, say('doneText')))) }, say('start')),
        ]
      : [make('strong', {}, say('caughtUp')), make('p', {}, say('caughtUpText'))]);
  putInside(where, card);
  return () => {
    theWindow?.close();
    removeFromPage(card);
  };
}

/** Show the questions one at a time in a window over the page. */
function goThroughThem(questions, whenDone) {
  let at = 0;
  const body = make('div', { class: 'qt-window' });
  const theWindow = openAWindowOnTop({ title: say('title'), body });
  function showTheQuestion() {
    const question = questions[at];
    let askedMoreOften = false;
    const next = () => {
      if (!askedMoreOften) seenToday(question); // asked more often: it stays due tomorrow
      at += 1;
      if (at < questions.length) return showTheQuestion();
      showInside(body, make('div', { class: 'qt-done' }, make('strong', {}, say('doneTitle')), make('p', {}, say('doneText'))));
      whenDone();
    };
    showInside(body,
      make('div', { class: 'qt-progress' }, say('count', at + 1, questions.length)),
      make('div', { class: 'qt-from' }, say('from', question.pageTitle)),
      make('h3', { class: 'qt-ask' }, question.ask),
      make('div', { class: 'prose compact qt-answer', html: markdownToPage(question.answer).html }),
      make('div', { class: 'qt-actions' },
        make('button', { type: 'button', class: 'btn ghost', onclick: (click) => { askMoreOften(question); askedMoreOften = true; letItBeUsed(click.currentTarget, false); setText(click.currentTarget, say('willAskMore')); } }, say('askMore')),
        make('button', { type: 'button', class: 'btn ghost', onclick: () => { theWindow.close(); changeTheAddress(`#/note/${question.noteId}`); } }, say('openPage')),
        make('button', { type: 'button', class: 'btn primary', onclick: next }, say('next'))));
  }
  showTheQuestion();
  return theWindow;
}
