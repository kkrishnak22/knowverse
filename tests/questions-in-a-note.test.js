// The Q&A tab reads a note's "## Questions" section; the page must not show it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { splitOffTheQuestions } from '../app/notes/questions-in-a-note.js';

const note = `Intro words.

## Questions

In short: menus first.

### Why avoid scripts? [interview]

Because upgrades.
Two lines.

### What is an instance?

A company's own copy.

### No answer here

## Subtopics

- [[Other]]`;

test('the questions come out of the note, and the page keeps everything else', () => {
  const { body, inShort, questions } = splitOffTheQuestions(note);
  assert.equal(inShort, 'In short: menus first.');
  assert.deepEqual(questions, [
    { ask: 'Why avoid scripts?', interview: true, answer: 'Because upgrades.\nTwo lines.' },
    { ask: 'What is an instance?', interview: false, answer: "A company's own copy." },
  ]);
  assert.ok(!body.includes('Questions') && !body.includes('Why avoid'));
  assert.ok(body.includes('Intro words.') && body.includes('## Subtopics') && body.includes('[[Other]]'));
});

test('a note without questions is left exactly as it is', () => {
  const { body, questions, inShort } = splitOffTheQuestions('Just words.\n\n## More\n\nText');
  assert.equal(body, 'Just words.\n\n## More\n\nText');
  assert.deepEqual(questions, []);
  assert.equal(inShort, '');
});

const notesIn = (folder) => readdirSync(folder).flatMap((name) => {
  const path = join(folder, name);
  return statSync(path).isDirectory() ? notesIn(path) : name.endsWith('.md') ? [path] : [];
});

test('a Telugish note asks as many questions as its English note', () => {
  for (const path of notesIn('notes').filter((p) => p.endsWith('.te.md'))) {
    const english = splitOffTheQuestions(readFileSync(path.replace(/\.te\.md$/, '.md'), 'utf8')).questions;
    const telugish = splitOffTheQuestions(readFileSync(path, 'utf8')).questions;
    assert.equal(telugish.length, english.length, `${path} has ${telugish.length} questions, the English note ${english.length}`);
    telugish.forEach((q, i) => assert.equal(q.interview, english[i].interview, `${path} question ${i + 1}: [interview] marks differ`));
  }
});
