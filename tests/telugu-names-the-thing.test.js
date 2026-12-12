// Telugish names the thing it talks about instead of pointing back with "daanni" / "daani" ("it",
// "its"): a long Telugu sentence full of "daanni" leaves the student guessing what it means, and it is
// the clearest sign of a line translated from English (docs/telugu-style-guide.md §1b). Checked
// everywhere Telugish lives: notes and their Telugu narrations, films, the game and every screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// "daanni", "daani", "daaniki", "daanilo", "okadaanilo", "inkokadaanni"…, starting a word. The verb
// endings "cheyyadaniki" / "maarchadanni" (to do, changing) sit inside a word, so they never match.
// In Telugu script: దాన్ని, దాని, దానికి… (and ఒకదాని…), but not చెయ్యడానికి, which is డా, not దా.
const POINTS_BACK = /(?<![a-z])(?:oka|inkoka|inko)?daa?n[ni][a-z]*|(?<![ఀ-౿])(?:ఒక|ఇంకొక)?దాన[ఀ-౿]*/gi;

function wordsThatPointBack(text) {
  return [...text.matchAll(POINTS_BACK)].map((found) => found[0]);
}

function filesIn(folder, wanted) {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return filesIn(path, wanted);
    return wanted(name) ? [path] : [];
  });
}

const offenders = (files) => files.flatMap((file) => wordsThatPointBack(readFileSync(file, 'utf8')).map((word) => `${file}: ${word}`));

test('the check finds "daanni" and leaves verb endings alone', () => {
  assert.deepEqual(wordsThatPointBack('Daanni open chesi, daani peru cheppandi'), ['Daanni', 'daani']);
  assert.deepEqual(wordsThatPointBack('okadaanilo vachina problem'), ['okadaanilo']);
  assert.deepEqual(wordsThatPointBack('report cheyyadaniki, maarchadanni aapandi'), []);
  assert.deepEqual(wordsThatPointBack('దాన్ని చూడు, రిపోర్ట్ చెయ్యడానికి'), ['దాన్ని']);
});

test('Telugish notes and their Telugu narrations name the thing instead of "daanni"', () => {
  assert.deepEqual(offenders(filesIn('notes', (name) => name.endsWith('.te.md') || name.endsWith('.te.voice.txt'))), []);
});

test('films, the game and every screen name the thing instead of "daanni"', () => {
  assert.deepEqual(offenders(filesIn('app', (name) => name.endsWith('.js'))), []);
});
