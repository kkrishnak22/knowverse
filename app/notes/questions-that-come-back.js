// Which questions come back today. When someone opens a page that has questions (the Q&A tab,
// app/documentation/questions-panel.js), its questions are remembered; from the next day they come
// back on Learn (app/learn/questions-today/), a few at a time, each one later than the time before.
//
// Nothing is marked right or wrong. Seeing a question moves it one step further away; "Ask me this
// more often" brings it back to the start. Research found growing gaps and equal gaps work about as
// well (Karpicke & Roediger 2007; a 2020 review of 54 results), so the steps are simple and widen
// slowly, to keep the daily list short.

import { readSaved, writeSaved } from '../shared/saved-in-this-browser.js';

const SAVED_AS = 'snu.questionsBack';
const DAYS_UNTIL_NEXT_TIME = [1, 3, 7, 14, 30, 60];
export const MOST_IN_ONE_DAY = 6;

/** Today, as a whole number of days (counted in this computer's own time zone). */
export function today(moment = new Date()) {
  return Math.floor((moment.getTime() - moment.getTimezoneOffset() * 60000) / 86400000);
}

const questionKey = (noteId, number) => `${noteId}#${number}`;
export const readTheQuestionKey = (key) => {
  const at = key.lastIndexOf('#');
  return { noteId: key.slice(0, at), number: Number(key.slice(at + 1)) };
};

/** Remember a page's questions the first time it is opened; they first come back tomorrow. */
export function rememberThePagesQuestions(noteId, howMany, { saved = readSaved(SAVED_AS, {}), day = today() } = {}) {
  let changed = false;
  for (let number = 0; number < howMany; number++) {
    const key = questionKey(noteId, number);
    if (saved[key]) continue;
    saved[key] = { step: 0, due: day + DAYS_UNTIL_NEXT_TIME[0] };
    changed = true;
  }
  if (changed) writeSaved(SAVED_AS, saved);
  return saved;
}

/** Today's questions, the longest-waiting first: [{ noteId, number }]. */
export function questionsDueToday({ saved = readSaved(SAVED_AS, {}), day = today() } = {}) {
  return Object.entries(saved)
    .filter(([, when]) => when.due <= day)
    .sort(([, a], [, b]) => a.due - b.due)
    .slice(0, MOST_IN_ONE_DAY)
    .map(([key]) => readTheQuestionKey(key));
}

/** The question was seen today: it comes back a step later. */
export function seenToday({ noteId, number }, { saved = readSaved(SAVED_AS, {}), day = today() } = {}) {
  const when = saved[questionKey(noteId, number)];
  if (!when) return;
  when.step = Math.min(when.step + 1, DAYS_UNTIL_NEXT_TIME.length - 1);
  when.due = day + DAYS_UNTIL_NEXT_TIME[when.step];
  writeSaved(SAVED_AS, saved);
}

/** "Ask me this more often": the question starts again from tomorrow. */
export function askMoreOften({ noteId, number }, { saved = readSaved(SAVED_AS, {}), day = today() } = {}) {
  const when = saved[questionKey(noteId, number)];
  if (!when) return;
  when.step = 0;
  when.due = day + DAYS_UNTIL_NEXT_TIME[0];
  writeSaved(SAVED_AS, saved);
}

/** Forget questions whose page or question no longer exists (it was renamed or removed). */
export function forgetMissingQuestions(stillThere, { saved = readSaved(SAVED_AS, {}) } = {}) {
  const missing = Object.keys(saved).filter((key) => !stillThere(readTheQuestionKey(key)));
  missing.forEach((key) => delete saved[key]);
  if (missing.length) writeSaved(SAVED_AS, saved);
}

/** Everything remembered so far: { 'note id#number': { step, due } }. */
export const readSavedQuestions = () => readSaved(SAVED_AS, {});
