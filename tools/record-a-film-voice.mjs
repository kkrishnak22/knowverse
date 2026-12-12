// Records a played film's voice (app/lesson-blocks/played-film/films/<name>/voice/).
//
//   npm run film-voice -- before-you-script               English, every beat (Kokoro, af_heart)
//   npm run film-voice -- before-you-script 3 7           English, only beats 3 and 7
//   npm run film-voice -- before-you-script --te          Telugu, every beat (Indic Tiny TTS, female), best of 3 takes
//   npm run film-voice -- before-you-script --te 14 --takes 5
//   npm run film-voice -- what-is-an-instance moments [asha]   the look-closer moments (moment-<id>.mp3)
//
// The voice environments are the same as for `npm run voice` (setup steps at the top of
// tools/record-voices.mjs). The recorders are tools/voice/record-film-english.py and
// record-film-telugu.py; how and why they work: docs/making-played-lessons.md.

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const asked = process.argv.slice(2);
const telugu = asked.includes('--te');
const rest = asked.filter((word) => word !== '--te');
if (!rest.length || rest[0].startsWith('-')) {
  console.error('Usage: npm run film-voice -- <film name> [--te] [beat numbers] [--takes 3]');
  process.exit(1);
}
const environment = telugu ? '.venv-voice-te' : '.venv-voice';
const python = [`${environment}/Scripts/python.exe`, `${environment}/bin/python`].map((path) => join(root, path)).find(existsSync);
if (!python) {
  console.error(`No voice environment (${environment}). See the setup steps at the top of tools/record-voices.mjs.`);
  process.exit(1);
}
if (telugu) await stopIfTheTeluguIsMisspelt(rest[0]);
const recorder = join(root, 'tools', 'voice', telugu ? 'record-film-telugu.py' : 'record-film-english.py');
const run = spawnSync(python, [recorder, ...rest], { stdio: 'inherit', cwd: root, env: { ...process.env, PYTHONIOENCODING: 'utf8' } });
process.exit(run.status ?? 1);

/** Nothing is recorded while a Telugu line does not match its caption (docs/telugu-style-guide.md, "Checks"). */
async function stopIfTheTeluguIsMisspelt(film) {
  const { problemsWithTheLine, readTheWordList, readTheRealTeluguWords } = await import('./telugu/compare-telugish-with-telugu.mjs');
  const wordList = readTheWordList();
  const realWords = readTheRealTeluguWords();
  const file = join(root, 'app', 'lesson-blocks', 'played-film', 'films', film, 'beats-telugish.js');
  if (!existsSync(file)) return;
  const { TELUGISH_BEATS } = await import(pathToFileURL(file).href);
  const momentsFile = join(dirname(file), 'moments-telugish.js');
  const { TELUGISH_MOMENTS = [] } = existsSync(momentsFile) ? await import(pathToFileURL(momentsFile).href) : {};
  const problems = [
    ...TELUGISH_BEATS.flatMap((beat, b) => problemsWithTheLine(beat.te, beat.say, wordList, realWords).map((problem) => `  part ${b + 1}: ${problem}`)),
    ...TELUGISH_MOMENTS.flatMap((moment) => problemsWithTheLine(moment.te, moment.say, wordList, realWords).map((problem) => `  moment ${moment.id}: ${problem}`)),
  ];
  if (!problems.length) return;
  console.error(`The Telugu of "${film}" does not match its captions yet, so nothing was recorded:\n${problems.join('\n')}`);
  process.exit(1);
}
