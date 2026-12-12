// The words of the voice studio (voice-studio.js): the clip and run states, what every number means
// in plain words, recorder errors in plain words, and how times are written.

import { make, makeIcon } from '../shared/page-pieces.js';

// Status colours with an icon and a word each, so colour never carries the meaning alone.
export const STATE = {
  ready: { label: 'Ready', ico: 'check', color: '#0ca30c' },
  waiting: { label: 'Waiting', ico: 'clock', color: '#fab219' },
  missing: { label: 'Missing', ico: 'minus', color: '#7c7c8a' },
  recording: { label: 'Recording', ico: 'cpu', color: '#3987e5' },
};
export const RUN_STATE = {
  loading: { label: 'Loading model', color: '#3987e5', live: true },
  recording: { label: 'Recording', color: '#3987e5', live: true },
  writing: { label: 'Saving list', color: '#3987e5', live: true },
  done: { label: 'Finished', color: '#0ca30c' },
  failed: { label: 'Failed', color: '#d03b3b' },
  stalled: { label: 'Stopped', color: '#d03b3b' },
  idle: { label: 'Idle', color: '#7c7c8a' },
};

export const clock = (ms) => {
  if (ms == null || !isFinite(ms)) return '–';
  const s = Math.max(0, Math.round(ms / 1000));
  return s >= 3600 ? `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
export const time = (ms) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const LANG = { en: 'English', te: 'Telugu' };

// What each number and label means, in plain words. Shown when you hover (or focus) it.
export const EXPLAIN = {
  run: 'How many recordings this session has finished, out of how many it was asked to make. One recording (a "clip") is one game step or one part of a lesson.',
  elapsed: 'How long this recording session has been running.',
  left: 'A guess at how long until every clip in this session is done. It is based on how fast the computer has been making each sentence so far, so it settles down after a few sentences.',
  speed: 'How hard the computer works for each second of speech. For example 14x means about 14 seconds of work for every 1 second you will hear. It runs on your processor, not a graphics card, so it is slow but free.',
  ready: 'How many recordings the website can play right now, out of every recording it needs (English and Telugu, the game and the lessons).',
  now: 'The clip the computer is making right now. Clips are made one sentence at a time.',
  sentence: 'How far into the current clip it is. Each clip is made sentence by sentence and then joined together.',
  spoken: 'The exact sentence the voice is saying, in Telugu script. This is what the computer reads aloud.',
  letters: 'The same sentence written in English letters, so you can read along. The spelling is a reading aid, not exact.',
  meaning: 'What this clip says, in English: the English version of the same game step.',
  partMeaning: 'What this lesson part says, in English: the English version of the same part. The Telugu clip covers all of it.',
  wave: 'The sound of the last finished clip. Tall parts are speech, flat parts are pauses. Click to listen.',
  chart: 'Each bar is one clip in this session. The taller the bar, the longer the computer took to make it. Long lesson parts take the longest. A thin line means it is not made yet.',
  clips: 'Every recording the website uses, and whether it can be played yet.',
  set: 'Green: ready, the website plays it. Yellow: recorded but not switched on yet (that happens by itself when the session ends). Grey: not recorded yet.',
  log: 'Everything that happened in this session, newest at the top.',
  state: 'Ready: the website plays it. Waiting: recorded, switched on when the session ends. Missing: not recorded yet. Recording: being made right now.',
  length: 'How long the recording plays, in seconds.',
  telugish: 'Telugish is Telugu written in English letters, the way it appears on screen.',
};
export const RUN_EXPLAIN = {
  loading: 'The computer is loading the voice model (a 3.8 GB file) into memory. Recording starts in a minute or two.',
  recording: 'The computer is making the recordings right now.',
  writing: 'Every clip is made; it is now saving the list that switches them on for the website.',
  done: 'The session finished. Its recordings are switched on and the website plays them.',
  failed: 'The session stopped with an error. The terminal where it ran shows what went wrong.',
  stalled: 'The session has not reported anything for a few minutes, so it has probably stopped.',
  idle: 'Nothing is recording. Start a session with npm run voice in a terminal.',
};
/** A recorder error in plain words (the technical line is shown under it). */
export function plainError(error = '') {
  if (/PermissionError|Access is denied|EBUSY|EPERM/i.test(error)) return 'Windows blocked a file for a moment, because another program was reading it at the same time.';
  if (/MemoryError|out of memory|DefaultCPUAllocator/i.test(error)) return 'The computer ran out of memory. Close other big programs and try again.';
  if (/KeyboardInterrupt/i.test(error)) return 'The recording was stopped by hand.';
  if (/gated|401|403|token|log ?in/i.test(error)) return 'Hugging Face would not hand over the voice model: the sign-in is missing or has expired.';
  if (/No such file|FileNotFound|ENOENT/i.test(error)) return 'A file it needed was not found.';
  return 'The recorder hit an unexpected problem.';
}

/** A small (i) that shows an explanation on hover or keyboard focus. */
export const info = (text) => make('span', { class: 'vs-i', title: text, tabindex: '0', role: 'img', 'aria-label': text }, makeIcon('info'));
