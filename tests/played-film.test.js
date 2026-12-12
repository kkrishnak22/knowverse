// The played film (app/lesson-blocks/played-film/): its clock maths can be silently wrong (a cue
// on the wrong word, a caption out of step, a Telugu scene firing at the English moment), so it
// is checked here by hand, together with the film "Before you script" itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { joinPunctuationToItsWord, writtenTheWayItIsRead, momentOf, stretchToTheOtherVoice, laceTheFilmTogether } from '../app/lesson-blocks/played-film/film-timeline.js';
import { whereEverythingIsAt, mixTheColours, EASES } from '../app/lesson-blocks/played-film/film-moves.js';
import { captionGroupsOf } from '../app/lesson-blocks/played-film/film-captions.js';
import { readTheFilmBlock } from '../app/lesson-blocks/played-film/film-block-text.js';
import { FILM } from '../app/lesson-blocks/played-film/films/before-you-script/film.js';
import { FILMS } from '../app/lesson-blocks/played-film/all-films.js';

const word = (w, s, e, space = true) => ({ w, s, e, space });
const words = joinPunctuationToItsWord([word('fixes', 0, 0.4), word('for', 0.5, 0.6), word('old', 0.7, 0.9, false), word('.', 0.9, 0.95), word('fixes', 1.2, 1.5)]);

test('punctuation the voice says on its own joins the word before it', () => {
  assert.deepEqual(words.map((w) => w.text), ['fixes', 'for', 'old.', 'fixes']);
  assert.equal(words[2].e, 0.95);
});

test('a cue finds its word, its second time, a shift, and the end of the part', () => {
  assert.equal(momentOf('for', words, 2), 0.5);
  assert.equal(momentOf('fixes#2', words, 2), 1.2);
  assert.equal(momentOf('fixes#2+0.3', words, 2), 1.5);
  assert.equal(momentOf('old', words, 2), 0.7);
  assert.equal(momentOf('end-1.5', words, 2), 0.5);
  assert.equal(momentOf(0.25, words, 2), 0.25);
  assert.equal(momentOf('missing', words, 2), null);
});

test('spoken spellings join back into the written word, keeping its timing', () => {
  const spoken = joinPunctuationToItsWord(['like', 'google', 'dot', 'service', 'now', 'dot', 'com,', 'for'].map((w, i) => word(w, i, i + 0.5)));
  const written = writtenTheWayItIsRead(spoken, [['google dot service now dot com', 'google.service-now.com']]);
  assert.deepEqual(written.map((w) => w.text), ['like', 'google.service-now.com,', 'for']);
  assert.equal(written[1].s, 1);
  assert.equal(written[1].e, 6.5);
});

test('in another language, moments between matching words are stretched to fit', () => {
  const english = joinPunctuationToItsWord([word('why', 1, 1.2), word('first', 3, 3.4)]);
  const telugish = joinPunctuationToItsWord([word('enduku', 2, 2.4), word('modata', 7, 7.3)]);
  const stretch = stretchToTheOtherVoice([['why', 'enduku'], ['first', 'modata']], english, 4, telugish, 9);
  assert.equal(stretch(1), 2);
  assert.equal(stretch(3), 7);
  assert.equal(stretch(2), 4.5);
  assert.equal(stretch(4), 9);
});

test('a piece is where its cues put it at any moment, without remembering the frame before', () => {
  const cues = [{ start: 1, length: 2, ease: 'linear', piece: 'box', change: { x: 100 } }, { start: 2, length: 0, ease: 'linear', piece: 'box', change: { type: 'hello' } }];
  const rest = () => ({ x: 0, y: 0, s: 1, r: 0, o: 1 });
  assert.equal(whereEverythingIsAt(0.5, cues, rest).size, 0);
  assert.equal(whereEverythingIsAt(2, cues, rest).get('box').x, 50);
  assert.equal(whereEverythingIsAt(2, cues, rest).get('box').text, 'hello');
  assert.equal(whereEverythingIsAt(9, cues, rest).get('box').x, 100);
  assert.equal(mixTheColours('#000000', '#ffffff', 0.5), '#808080');
  for (const [name, ease] of Object.entries(EASES)) assert.ok(Math.abs(ease(1) - 1) < 1e-9 && Math.abs(ease(0)) < 1e-9, name);
});

test('captions come a few words at a time and break at punctuation', () => {
  const groups = captionGroupsOf(['One', 'two,', 'three', 'four', 'five', 'six', 'seven'].map((text, i) => ({ text, s: i, e: i + 0.9 })));
  assert.deepEqual(groups.map((group) => group.map((w) => w.text).join(' ')), ['One two,', 'three four five six', 'seven']);
});

test('a kv-film block reads its film, look, part and length', () => {
  assert.deepEqual(readTheFilmBlock('before-you-script\nlook: chip\nfrom: 13\nlength: 0:30'), { name: 'before-you-script', look: 'chip', from: 13, length: '0:30' });
  assert.deepEqual(readTheFilmBlock('before-you-script'), { name: 'before-you-script', look: 'card', from: 1, length: '' });
});

// ---------- the film "Before you script" ----------
const VOICE = 'app/lesson-blocks/played-film/films/before-you-script/voice/';
const wordTimings = (language) => FILM.beats.en.map((_, b) => {
  const file = `${VOICE}${language}/beat-${b + 1}.words.json`;
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
});

test('Before you script: every part has a scene, a recording, and every cue word is spoken', () => {
  assert.ok(FILMS['before-you-script']);
  assert.equal(FILM.scenes.length, FILM.beats.en.length);
  const english = wordTimings('en');
  assert.ok(english.every(Boolean), 'every English part is recorded');
  const film = laceTheFilmTogether({ beats: FILM.beats.en, scenes: FILM.scenes, voiceWords: english });
  assert.deepEqual(film.cueWordsMissing, []);
  english.forEach((recording, b) => assert.equal(recording.words.map((w) => w.w).join(' ').replace(/\s+([.,?!:])/g, '$1').split(/\s+/).length,
    FILM.beats.en[b].say.split(/\s+/).length, `part ${b + 1}: the recording says the written words`));
});

test('Before you script in Telugish: one Telugu word for each Telugish word, and every matching word exists', () => {
  const english = wordTimings('en');
  FILM.beats.te.forEach((beat, b) => {
    assert.equal(beat.say.split(/\s+/).length, beat.te.split(/\s+/).length, `part ${b + 1}: say and te have the same number of words`);
    for (const [cue, matching] of beat.same) {
      const englishWords = joinPunctuationToItsWord(english[b].words);
      assert.notEqual(momentOf(cue, englishWords, english[b].seconds), null, `part ${b + 1}: English word “${cue}”`);
      const telugish = joinPunctuationToItsWord(beat.te.split(/\s+/).map((w, i) => word(w, i, i + 0.5)));
      assert.notEqual(momentOf(matching, telugish, 99), null, `part ${b + 1}: Telugish word “${matching}”`);
    }
  });
  const film = laceTheFilmTogether({ beats: FILM.beats.te, scenes: FILM.scenes, voiceWords: wordTimings('te'), englishWords: english });
  assert.deepEqual(film.cueWordsMissing, []);
});

test('a wait cue becomes a waiting point, not a move', () => {
  const beat = { say: 'fixes for old fixes' };
  const film = laceTheFilmTogether({ beats: [beat], scenes: [{ cues: [['for', 'box', { o: 1 }], ['old+0.2', 'wait', { spots: 'office' }]] }], voiceWords: [{ seconds: 2, words: [word('fixes', 0, 0.4), word('for', 0.5, 0.6), word('old', 0.7, 0.9), word('fixes', 1.2, 1.5)] }] });
  assert.deepEqual(film.cues.map((cue) => cue.piece), ['box']);
  assert.equal(film.waits.length, 1);
  assert.equal(film.waits[0].spots, 'office');
  assert.ok(Math.abs(film.waits[0].start - 0.9) < 1e-9);
});

test('What is an instance: every look-closer moment can be opened, and every cue word is spoken in both languages', async () => {
  const { FILM: INSTANCE } = await import('../app/lesson-blocks/played-film/films/what-is-an-instance/film.js');
  const folder = 'app/lesson-blocks/played-film/films/what-is-an-instance/voice/';
  const timings = (language, id) => {
    const file = `${folder}${language}/moment-${id}.words.json`;
    return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  };
  for (const spots of Object.values(INSTANCE.lookCloser)) for (const spot of spots) assert.ok(INSTANCE.moments[spot.moment], `moment “${spot.moment}” exists`);
  for (const [id, moment] of Object.entries(INSTANCE.moments)) {
    assert.ok(moment.scene && moment.te, `moment “${id}” has its pictures and its Telugish`);
    const english = timings('en', id);
    assert.ok(english, `moment “${id}” is recorded in English`);
    const inEnglish = laceTheFilmTogether({ beats: [moment.en], scenes: [moment.scene], voiceWords: [english] });
    assert.deepEqual(inEnglish.cueWordsMissing, [], `moment “${id}”`);
    const inTelugu = laceTheFilmTogether({ beats: [{ ...moment.en, ...moment.te, say: moment.te.te }], scenes: [moment.scene], voiceWords: [timings('te', id)], englishWords: [english] });
    assert.deepEqual(inTelugu.cueWordsMissing, [], `moment “${id}” in Telugish`);
  }
});
