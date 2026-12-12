// Prints one beat of a played film second by second: every spoken word with its time, and every move
// (cue) that starts then, so a person or a helper agent can see what the viewer sees and hears at each
// moment, and spot dead stretches where nothing moves. Typing taps (pieces ending in -arms) are
// summed up in one line at the end. Run:
//   node tools/film-second-by-second.mjs <film> <beat number> [--te]
// e.g. node tools/film-second-by-second.mjs what-is-an-instance 1

import { readFileSync, existsSync } from 'node:fs';
import { laceTheFilmTogether } from '../app/lesson-blocks/played-film/film-timeline.js';

const [filmName, beatText = '1', languageFlag] = process.argv.slice(2);
const inTelugu = languageFlag === '--te';
const folder = new URL(`../app/lesson-blocks/played-film/films/${filmName}/`, import.meta.url);
const { ENGLISH_BEATS } = await import(new URL('beats-english.js', folder));
const { TELUGISH_BEATS } = await import(new URL('beats-telugish.js', folder));
const { SCENES } = await import(new URL('scenes.js', folder));

const wordsOf = (language) => ENGLISH_BEATS.map((_, b) => {
  const file = new URL(`voice/${language}/beat-${b + 1}.words.json`, folder);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
});
const englishWords = wordsOf('en');
const timeline = laceTheFilmTogether({
  beats: inTelugu ? TELUGISH_BEATS : ENGLISH_BEATS,
  scenes: SCENES,
  voiceWords: inTelugu ? wordsOf('te') : englishWords,
  englishWords,
});

const beatIndex = Number(beatText) - 1;
const beat = timeline.beats[beatIndex];
const changeInWords = (change) => Object.entries(change).map(([name, value]) => `${name}=${typeof value === 'string' ? JSON.stringify(value) : value}`).join(' ');
const moments = [
  ...beat.words.map((word) => ({ at: word.s, line: `  says "${word.text}"` })),
  ...timeline.cues.filter((cue) => cue.beat === beatIndex && !cue.piece.endsWith('-arms'))
    .map((cue) => ({ at: cue.start - beat.start, line: `    ${cue.piece.padEnd(26)} ${changeInWords(cue.change)} over ${cue.length}s (${cue.ease})` })),
].sort((a, b) => a.at - b.at);
const typists = new Set(timeline.cues.filter((cue) => cue.beat === beatIndex && cue.piece.endsWith('-arms')).map((cue) => cue.piece));

console.log(`Beat ${beatText} (${inTelugu ? 'Telugu' : 'English'}), ${beat.length.toFixed(2)} s: ${beat.say}\n`);
let lastSecond = -1;
let lastMoveAt = 0;
for (const { at, line } of moments) {
  const second = Math.floor(at);
  if (second !== lastSecond) { console.log(`— ${second} s —`); lastSecond = second; }
  if (!line.startsWith('  says') && at - lastMoveAt > 1.5) console.log(`    (nothing moved for ${(at - lastMoveAt).toFixed(1)} s)`);
  if (!line.startsWith('  says')) lastMoveAt = at;
  console.log(`${at.toFixed(2).padStart(6)} ${line}`);
}
if (typists.size) console.log(`\nTyping hands (taps left out above): ${[...typists].join(', ')}`);
if (timeline.cueWordsMissing.length) console.log('\nCue words not found:', timeline.cueWordsMissing.join(', '));
