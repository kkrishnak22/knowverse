import test from 'node:test';
import assert from 'node:assert/strict';
import { splitTheNarrationFile, splitIntoSections, whatTheNarratorSays, fingerprintOf } from '../app/notes/lesson-parts.js';

test('the spoken text keeps the explanation and drops code and interactive pieces', () => {
  const md = [
    'A **program** is a list of [[Instructions|steps]]. See [the docs](https://x.y).',
    '',
    '```kv-robot',
    'title: should never be read',
    '```',
    '',
    '> [!analogy] Like a recipe',
    '> You do the steps *in order*.',
    '',
    '1. It runs `print("Hi")` in order',
    '- It is exact',
    '',
    '| a | table |',
    'definition → example',
  ].join('\n');
  const said = whatTheNarratorSays(md).split('\n');
  assert.deepEqual(said, [
    'A program is a list of steps. See the docs.',
    'Like a recipe.',
    'You do the steps in order.',
    'It runs print "Hi" in order.',
    'It is exact.',
    'definition, then example.',
  ]);
});

test('a recording matches only the exact text it was made from', () => {
  const a = whatTheNarratorSays('Click the button. Each click runs one line.');
  assert.equal(fingerprintOf(a), fingerprintOf(whatTheNarratorSays('Click the button. Each click runs one line.')), 'same text, same key');
  assert.notEqual(fingerprintOf(a), fingerprintOf(whatTheNarratorSays('Click the button. Each click runs two lines.')), 'any edit changes the key');
  assert.match(fingerprintOf(a), /^[0-9a-f]{8}$/);
});

test('lessons split into the intro and their known sections', () => {
  const parts = splitIntoSections('Intro text\n## See\nseen\n```\n## Play\n```\n## Play\nplayed');
  assert.equal(parts.intro, 'Intro text');
  assert.equal(parts.see, 'seen\n```\n## Play\n```', 'a heading inside a code block is not a section');
  assert.equal(parts.play, 'played');
});

test('figure blocks read their labels from the note (so a Telugish note translates them)', async () => {
  const { readTheFigureBlock } = await import('../app/lesson-blocks/drawn-pictures/drawn-pictures.js');
  assert.deepEqual(readTheFigureBlock('name: rover\nearth: Bhoomi · nuvvu\n\nbad line'), { name: 'rover', earth: 'Bhoomi · nuvvu' });
});

test('a Telugu narration file splits into parts, without reviewer notes or blank lines', () => {
  const txt = ['# a note for the reviewer', '', '## intro', 'బటన్ నొక్కు.', '', 'తర్వాత లైన్.', '## See', '# not read', 'ప్రోగ్రామ్ అంటే లిస్ట్.', '## play', ''].join('\r\n');
  assert.deepEqual(splitTheNarrationFile(txt), { intro: 'బటన్ నొక్కు.\nతర్వాత లైన్.', see: 'ప్రోగ్రామ్ అంటే లిస్ట్.' });
});

test('every Telugu narration covers each voiced part of its Telugish lesson', async () => {
  const { readdir, readFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  const walk = async (dir) => (await readdir(dir, { withFileTypes: true })).flatMap((e) => (e.isDirectory() ? [] : [join(dir, e.name)]));
  const dirs = async (dir) => [dir, ...(await Promise.all((await readdir(dir, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => dirs(join(dir, e.name))))).flat()];
  const files = (await Promise.all((await dirs('notes')).map(walk))).flat().filter((f) => f.endsWith('.te.voice.txt'));
  for (const f of files) {
    const said = splitTheNarrationFile(await readFile(f, 'utf8'));
    const body = (await readFile(f.replace(/\.voice\.txt$/, '.md'), 'utf8')).replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
    for (const [part, md] of Object.entries(splitIntoSections(body))) {
      if (whatTheNarratorSays(md).split(/\s+/).length < 6) continue;
      assert.ok(said[part], `${f} has no narration for "${part}"`);
      assert.ok(!/[A-Za-z]{3,}/.test(said[part]), `${f} "${part}" has English letters; the Telugu voice reads Telugu script only`);
    }
  }
});

test('Telugu script reads out in English letters, the way Telugish spells it', async () => {
  const { teluguToLatin } = await import('../app/developer-tools/telugu-to-english-letters.js');
  assert.equal(teluguToLatin('బటన్ నొక్కు.'), 'batan nokku.');
  assert.equal(teluguToLatin('ప్రోగ్రామ్ అంటే ఏంటి?'), 'prograam ante enti?');
  assert.equal(teluguToLatin('కంప్యూటర్ ఒక్క లైన్ చదివి'), 'kampyootar okka lain chadivi');
  assert.equal(teluguToLatin('నీళ్ళు ఏం'), 'neellu em');
  assert.equal(teluguToLatin('ఇన్‌స్ట్రక్షన్స్ print'), 'instrakshans print');
});
