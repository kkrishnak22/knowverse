// Voice studio: a dashboard for the recorded explanations. Open any page with ?voice before the #
// (http://localhost:3000/?voice#/learn). Nothing here loads for visitors: ../start-the-app.js imports this file
// only when ?voice is in the URL.
//
// Live: while `npm run voice` runs, the recorder keeps voice-progress.json up to date (see
// tools/record-voices.mjs and tools/voice/parler_tts_te.py). The dashboard shows the run's status, the
// clip and sentence being recorded (in Telugu script, in English letters, and its English meaning),
// a chart of how long each clip took, every clip the site knows with its state, and a log of events.
//
// Clip states:
//   Ready      listed in its set's voice.json and matching the text on screen: the site plays it
//   Waiting    the MP3 is on disk but not listed yet (a run lists its clips when it ends),
//              or it was recorded for older text (re-record it with npm run voice)
//   Missing    not recorded
//   Recording  being recorded now
// It checks every 2 s during a run and every 5 s otherwise, only while the tab is visible, and stops
// when closed.
//
// The studio's parts: voice-studio-clips.js (every clip and its state), voice-studio-cards.js (what
// is drawn), voice-studio-pictures.js (waveform and chart), voice-studio-words.js (states and plain
// explanations), voice-studio.css (the look).

import { make, showInside } from '../shared/page-pieces.js';
import { findOnPage, findAllOnPage, putOnTopOfThePage, removeFromPage, switchLook, setText, settingOf, putTheCursorIn,
  afterWaiting, whenThisHappens, whenKeyPressed, theWindow } from '../shared/browser-words.js';
import { theTabIsHidden, whenTheTabIsShownOrHidden } from '../shared/screen-words.js';
import { clipSets, check, json } from './voice-studio-clips.js';
import { RUN_STATE, LANG, clock, plainError } from './voice-studio-words.js';
import { drawWave, chartCard } from './voice-studio-pictures.js';
import { header, kpis, nowCard, setsCard, logCard } from './voice-studio-cards.js';

const POLL_LIVE_MS = 2000;
const POLL_IDLE_MS = 5000;
const STALL_MS = 4 * 60 * 1000; // no update for this long during a run: it probably stopped
const LOG_MAX = 60;

/** The studio's state, read by the cards. `run` is the last voice-progress.json read. */
function makeTheBoard() {
  return {
    compact: false, closed: false, run: null, sets: [], audio: null, playingFile: null,
    log: [], // { at, text }
    filter: { set: 'all', state: 'all', lang: 'all', q: '' },
    waveCanvas: null, wavePeaks: null, waveFile: null,
  };
}

/** The run's state, from the progress file: a live run that stopped reporting has stalled. */
function runStateOf(run) {
  if (!run) return 'idle';
  const live = ['loading', 'recording', 'writing'].includes(run.phase);
  if (live && Date.now() - (run.updatedAt || 0) > STALL_MS) return 'stalled';
  return RUN_STATE[run.phase] ? run.phase : 'idle';
}

/**
 * Time left in the run, from the average time per sentence so far (clips differ a lot in length:
 * 3 sentences or 24). With the run's plan (sentences per clip) it covers the whole run; without it
 * (an older recorder) only the clip being recorded, plus how many clips come after.
 */
function timeLeftIn(run) {
  const cur = run?.current;
  const finished = run?.finished || [];
  const plan = run?.plan;
  const doneSentences = (plan ? finished.reduce((a, f) => a + (plan[f.file] || 0), 0) : 0) + (cur ? cur.sentence - 1 : 0);
  const spent = (plan ? finished.reduce((a, f) => a + f.took, 0) : 0) + (cur ? (Date.now() - cur.began) / 1000 : 0);
  if (!cur || doneSentences < 1) return null;
  const perSentence = spent / doneSentences;
  if (plan) {
    const queued = (run.queue || []).filter((f) => f !== cur.file && !finished.some((x) => x.file === f));
    const remaining = cur.sentences - (cur.sentence - 1) + queued.reduce((a, f) => a + (plan[f] || 0), 0);
    return { ms: perSentence * remaining * 1000, note: `about ${clock(perSentence * 1000)} per sentence, ${remaining} to go` };
  }
  const after = (run.total || 0) - (run.done || 0) - 1;
  return { ms: perSentence * (cur.sentences - cur.sentence + 1) * 1000, note: `for this clip; ${after} more clip(s) after it` };
}

/** Where a clip file belongs: its set and clip, for names and meanings. */
function findTheClip(sets, file) {
  for (const s of sets) {
    const c = s.clips.find((x) => x.file === file);
    if (c) return { set: s, clip: c };
  }
  return null;
}

/** Turn the changes between two progress reads into log lines. */
function noteTheChanges(board, prev, next) {
  if (!next) return;
  const say = (text, at = Date.now()) => {
    board.log.unshift({ at, text });
    board.log.length = Math.min(board.log.length, LOG_MAX);
  };
  const nameOf = (file) => {
    const f = findTheClip(board.sets, file);
    return f ? `${f.clip.label} (${f.set.title}, ${LANG[f.set.lang]})` : file.split('/').at(-1);
  };
  const recorded = (f) => say(`Recorded ${nameOf(f.file)}: ${f.seconds} s of speech in ${clock(f.took * 1000)}`);
  if (!prev || prev.startedAt !== next.startedAt) {
    say(`Run started: ${next.total} clip(s) with ${next.model} (${next.voice})`, next.startedAt);
    (next.finished || []).forEach(recorded);
    return;
  }
  (next.finished || []).slice((prev.finished || []).length).forEach(recorded);
  if (prev.phase !== next.phase) say({ recording: 'Model loaded, recording', writing: 'All clips recorded, saving the list', done: 'Finished: clips listed, the site can play them', failed: `Run failed: ${next.error ? plainError(next.error) : 'see the terminal for the error'}` }[next.phase] || `Phase: ${next.phase}`);
  if (prev.current?.file !== next.current?.file && next.current) say(`Started ${nameOf(next.current.file)}`);
}

export function installVoiceBoard() {
  const board = makeTheBoard();
  const look = make('link', { rel: 'stylesheet', href: new URL('./voice-studio.css', import.meta.url).href });
  const root = make('div', { class: 'vs', 'data-devtools': '', role: 'dialog', 'aria-label': 'Voice studio' });
  const wrap = make('div', { class: 'vs-wrap' });
  root.append(wrap);
  let stopWaiting = () => {};
  let stopTicking = () => {};

  board.runKey = () => runStateOf(board.run);
  board.isLive = () => Boolean(RUN_STATE[board.runKey()].live);
  board.timeLeft = () => timeLeftIn(board.run);
  board.lookup = (file) => findTheClip(board.sets, file);
  board.paintWave = () => {
    if (!board.waveCanvas || !board.wavePeaks) return;
    const { audio } = board;
    const played = audio && board.playingFile === board.waveFile && audio.duration ? audio.currentTime / audio.duration : 0;
    drawWave(board.waveCanvas, board.wavePeaks, played);
  };
  board.play = (file) => {
    board.audio?.pause();
    if (board.playingFile === file) {
      board.playingFile = null;
      return draw();
    }
    const sound = new Audio(file);
    board.audio = sound;
    board.playingFile = file;
    whenThisHappens('ended', () => sound === board.audio && ((board.playingFile = null), draw()), { on: sound });
    whenThisHappens('timeupdate', () => sound === board.audio && board.paintWave(), { on: sound });
    sound.play().catch(() => {});
    draw();
  };
  board.toggleCompact = () => {
    board.compact = !board.compact;
    switchLook(root, 'compact', board.compact);
    draw();
  };

  function draw(keepFocus = false) {
    const active = document.activeElement;
    const focused = keepFocus && active?.closest('.vs') ? settingOf(active, 'aria-label') : null;
    const scroll = findOnPage('.vs-scroll', root)?.scrollTop || 0;
    showInside(wrap, header(board), kpis(board), make('div', { class: 'vs-grid' }, nowCard(board), chartCard(board)), setsCard(board), logCard(board));
    const list = findOnPage('.vs-scroll', root);
    if (list) list.scrollTop = scroll;
    const box = focused && findOnPage(`[aria-label="${focused}"]`, root);
    if (box) {
      putTheCursorIn(box);
      box.setSelectionRange?.(box.value.length, box.value.length);
    }
    board.paintWave();
  }
  board.draw = draw;

  async function refresh() {
    if (board.closed) return;
    const [progress, checked] = await Promise.all([json('voice-progress.json'), Promise.all(clipSets().map(check))]);
    if (board.closed) return;
    board.sets = checked;
    const before = board.run;
    board.run = progress;
    noteTheChanges(board, before, board.run);
    // Don't redraw under someone typing in the search box, or while they read a hover explanation
    // (a redraw would replace the element and close it); the next check catches up.
    const reading = findAllOnPage(':hover', root).some((el) => el.dataset.tip || el.closest('.vs-chart'));
    if (!document.activeElement?.closest('.vs-filters') && !reading) draw();
    waitForTheNextCheck();
  }
  function tickTheElapsedClock() {
    const clockOnScreen = findOnPage('[data-elapsed]', root);
    if (clockOnScreen && board.run) setText(clockOnScreen, clock(Date.now() - board.run.startedAt));
    stopTicking = afterWaiting(1000, tickTheElapsedClock);
  }
  function waitForTheNextCheck() {
    stopWaiting();
    stopTicking();
    if (board.closed || theTabIsHidden()) return;
    stopWaiting = afterWaiting(board.isLive() ? POLL_LIVE_MS : POLL_IDLE_MS, refresh);
    if (board.isLive()) stopTicking = afterWaiting(1000, tickTheElapsedClock); // only the elapsed clock ticks between checks
  }

  const stopListening = [
    whenTheTabIsShownOrHidden(() => (theTabIsHidden() ? (stopWaiting(), stopTicking()) : refresh())),
    whenKeyPressed((key) => key.name === 'Escape' && !board.compact && !key.cameFrom('input, select') && close()),
    whenThisHappens('resize', board.paintWave, { on: theWindow }),
  ];
  function close() {
    board.closed = true;
    stopWaiting();
    stopTicking();
    stopListening.forEach((stop) => stop());
    board.audio?.pause();
    removeFromPage(root);
    removeFromPage(look);
  }
  board.close = close;

  document.head.append(look);
  putOnTopOfThePage(root);
  draw();
  refresh();
  return close;
}
