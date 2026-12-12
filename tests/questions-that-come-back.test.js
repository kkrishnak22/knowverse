// Questions come back on Learn: tomorrow first, then later each time; never more than a few a day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rememberThePagesQuestions, questionsDueToday, seenToday, askMoreOften, forgetMissingQuestions, MOST_IN_ONE_DAY, today } from '../app/notes/questions-that-come-back.js';

test('a page read today asks nothing today, and everything tomorrow', () => {
  const saved = rememberThePagesQuestions('a/page', 3, { saved: {}, day: 100 });
  assert.deepEqual(questionsDueToday({ saved, day: 100 }), []);
  assert.deepEqual(questionsDueToday({ saved, day: 101 }), [0, 1, 2].map((number) => ({ noteId: 'a/page', number })));
});

test('opening the page again does not start its questions over', () => {
  const saved = rememberThePagesQuestions('a/page', 1, { saved: {}, day: 100 });
  seenToday({ noteId: 'a/page', number: 0 }, { saved, day: 101 });
  rememberThePagesQuestions('a/page', 1, { saved, day: 102 });
  assert.equal(saved['a/page#0'].step, 1);
});

test('each time it is seen, the question waits longer', () => {
  const saved = rememberThePagesQuestions('n', 1, { saved: {}, day: 0 });
  const gaps = [];
  let day = 1;
  for (let i = 0; i < 7; i++) {
    seenToday({ noteId: 'n', number: 0 }, { saved, day });
    gaps.push(saved['n#0'].due - day);
    day = saved['n#0'].due;
  }
  assert.deepEqual(gaps, [3, 7, 14, 30, 60, 60, 60]);
  askMoreOften({ noteId: 'n', number: 0 }, { saved, day });
  assert.equal(saved['n#0'].due, day + 1);
});

test('a busy day is cut short, the longest-waiting first', () => {
  const saved = {};
  rememberThePagesQuestions('new', 5, { saved, day: 10 });
  rememberThePagesQuestions('old', 5, { saved, day: 1 });
  const due = questionsDueToday({ saved, day: 20 });
  assert.equal(due.length, MOST_IN_ONE_DAY);
  assert.deepEqual(due.slice(0, 5).map((q) => q.noteId), ['old', 'old', 'old', 'old', 'old']);
});

test('questions of a removed page are forgotten; ids with # inside still read back', () => {
  const saved = rememberThePagesQuestions('x#y', 2, { saved: {}, day: 0 });
  forgetMissingQuestions(({ noteId, number }) => noteId === 'x#y' && number === 0, { saved });
  assert.deepEqual(Object.keys(saved), ['x#y#0']);
});

test('the day changes at midnight in the visitor\'s own time', () => {
  assert.equal(today(new Date(2026, 11, 9, 23, 59)) + 1, today(new Date(2026, 11, 10, 0, 1)));
});
