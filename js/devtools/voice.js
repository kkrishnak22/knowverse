// Voice studio: a dashboard for the recorded explanations. Open any page with ?voice before the #
// (http://localhost:3000/?voice#/learn). Nothing here loads for visitors: app.js imports this file
// only when ?voice is in the URL.
//
// Live: while `npm run voice` runs, the recorder keeps voice-progress.json up to date (see
// scripts/voice.mjs and scripts/voice/parler_tts_te.py). The dashboard shows the run's status, the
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

import { h, fill, icon } from '../core/ui.js';
import { vault } from '../core/store.js';
import { splitSections, speechText, textKey } from '../core/lesson.js';
import { TEACH, IDEA, clipId, ideaClipId } from '../kit/rover/teach.js';
import { teluguToLatin } from './translit.js';

const POLL_LIVE_MS = 2000;
const POLL_IDLE_MS = 5000;
const STALL_MS = 4 * 60 * 1000; // no update for this long during a run: it probably stopped
const MIN_WORDS = 6; // the same rule as scripts/voice.mjs: shorter parts get no clip
const LOG_MAX = 60;
const body = (md) => String(md || '').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');

// Status colours with an icon and a word each, so colour never carries the meaning alone.
const STATE = {
  ready: { label: 'Ready', ico: 'check', color: '#0ca30c' },
  waiting: { label: 'Waiting', ico: 'clock', color: '#fab219' },
  missing: { label: 'Missing', ico: 'minus', color: '#7c7c8a' },
  recording: { label: 'Recording', ico: 'cpu', color: '#3987e5' },
};
const RUN_STATE = {
  loading: { label: 'Loading model', color: '#3987e5', live: true },
  recording: { label: 'Recording', color: '#3987e5', live: true },
  writing: { label: 'Saving list', color: '#3987e5', live: true },
  done: { label: 'Finished', color: '#0ca30c' },
  failed: { label: 'Failed', color: '#d03b3b' },
  stalled: { label: 'Stopped', color: '#d03b3b' },
  idle: { label: 'Idle', color: '#7c7c8a' },
};

/** Every clip the site can play: where it lives, what it must match, and what it means in English. */
function clipSets() {
  const game = (lang, dir) => ({
    title: 'Mission Control · Explain',
    lang,
    manifest: `assets/voice/rover/${dir}voice.json`,
    group: 'clips',
    // Explain's "idea" act first (i1-1…), then its screen tour (m1-1…).
    clips: [
      ...IDEA.flatMap((beats, mi) => beats.map((s, bi) => [ideaClipId(mi, bi), `Mission ${mi + 1} · idea ${bi + 1}`, s])),
      ...TEACH.flatMap((steps, mi) => steps.map((s, si) => [clipId(mi, si), `Mission ${mi + 1} · step ${si + 1}`, s])),
    ].map(([id, label, s]) => ({
      id,
      label,
      file: `assets/voice/rover/${dir}${id}.mp3`,
      key: textKey(s[lang]),
      meaning: s.en,
      telugish: lang === 'te' ? s.te : '',
    })),
  });
  const sets = [game('en', ''), game('te', 'te/')];
  for (const note of vault.all.filter((n) => n.lesson && (n.voice || n.voiceTe || n.te))) {
    const dir = note.id.split('/').slice(0, -1).join('/');
    const name = note.id.split('/').at(-1);
    const english = Object.fromEntries(Object.entries(splitSections(body(note.body))).map(([p, md]) => [p, speechText(md)]));
    const lesson = (lang, md, suffix) => ({
      title: note.title,
      lang,
      manifest: `content/${dir}/${name}${suffix}.json`,
      group: 'parts',
      clips: Object.entries(splitSections(body(md)))
        .map(([part, text]) => [part, speechText(text)])
        .filter(([, said]) => said.split(/\s+/).length >= MIN_WORDS)
        .map(([part, said]) => ({ id: part, label: `Part: ${part}`, file: `content/${dir}/${name}${suffix}/${part}.mp3`, key: textKey(said), meaning: english[part] || '', telugish: lang === 'te' ? said : '' })),
    });
    sets.push(lesson('en', note.body, '.voice'));
    if (note.te) sets.push(lesson('te', note.te.body, '.te.voice'));
  }
  return sets.filter((s) => s.clips.length);
}

const exists = (url) => fetch(url, { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok, () => false);
const json = (url) => fetch(url, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null), () => null);

/** Every clip of a set with its state. */
async function check(set) {
  const manifest = await json(set.manifest);
  const clips = await Promise.all(set.clips.map(async (c) => {
    const listed = manifest?.[set.group]?.[c.id];
    // The game times each step to its clip, so it plays only clips with a length; lessons need none.
    if (listed && listed.key === c.key && (listed.seconds || set.group !== 'clips')) return { ...c, state: 'ready', seconds: listed.seconds };
    return { ...c, state: (await exists(c.file)) ? 'waiting' : 'missing' };
  }));
  return { ...set, clips, engine: manifest ? `${manifest.model} · ${manifest.voice}` : '' };
}

const clock = (ms) => {
  if (ms == null || !isFinite(ms)) return '–';
  const s = Math.max(0, Math.round(ms / 1000));
  return s >= 3600 ? `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}m` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const time = (ms) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const LANG = { en: 'English', te: 'Telugu' };

// What each number and label means, in plain words. Shown when you hover (or focus) it.
const EXPLAIN = {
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
const RUN_EXPLAIN = {
  loading: 'The computer is loading the voice model (a 3.8 GB file) into memory. Recording starts in a minute or two.',
  recording: 'The computer is making the recordings right now.',
  writing: 'Every clip is made; it is now saving the list that switches them on for the website.',
  done: 'The session finished. Its recordings are switched on and the website plays them.',
  failed: 'The session stopped with an error. The terminal where it ran shows what went wrong.',
  stalled: 'The session has not reported anything for a few minutes, so it has probably stopped.',
  idle: 'Nothing is recording. Start a session with npm run voice in a terminal.',
};
/** A recorder error in plain words (the technical line is shown under it). */
function plainError(error = '') {
  if (/PermissionError|Access is denied|EBUSY|EPERM/i.test(error)) return 'Windows blocked a file for a moment, because another program was reading it at the same time.';
  if (/MemoryError|out of memory|DefaultCPUAllocator/i.test(error)) return 'The computer ran out of memory. Close other big programs and try again.';
  if (/KeyboardInterrupt/i.test(error)) return 'The recording was stopped by hand.';
  if (/gated|401|403|token|log ?in/i.test(error)) return 'Hugging Face would not hand over the voice model: the sign-in is missing or has expired.';
  if (/No such file|FileNotFound|ENOENT/i.test(error)) return 'A file it needed was not found.';
  return 'The recorder hit an unexpected problem.';
}

/** A small (i) that shows an explanation on hover or keyboard focus. */
const info = (text) => h('span', { class: 'vs-i', title: text, tabindex: '0', role: 'img', 'aria-label': text }, icon('info'));

/** Peak heights of an audio file for a waveform, decoded once per file. */
const peaksCache = new Map();
function peaksOf(url, bars) {
  if (!peaksCache.has(url)) {
    peaksCache.set(url, fetch(url, { cache: 'no-store' })
      .then((r) => r.arrayBuffer())
      .then((buf) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(buf))
      .then((audio) => {
        const data = audio.getChannelData(0);
        const step = Math.max(1, Math.floor(data.length / bars));
        const peaks = Array.from({ length: bars }, (_, i) => {
          let m = 0;
          for (let j = i * step; j < (i + 1) * step && j < data.length; j++) m = Math.max(m, Math.abs(data[j]));
          return m;
        });
        const top = Math.max(...peaks) || 1;
        return peaks.map((p) => p / top);
      })
      .catch(() => null));
  }
  return peaksCache.get(url);
}

function drawWave(canvas, peaks, played) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const ht = canvas.clientHeight;
  if (!w || !ht) return;
  canvas.width = w * dpr;
  canvas.height = ht * dpr;
  const g = canvas.getContext('2d');
  g.scale(dpr, dpr);
  const bw = w / peaks.length;
  peaks.forEach((p, i) => {
    const bh = Math.max(2, p * (ht - 4));
    g.fillStyle = i / peaks.length < played ? '#3987e5' : 'rgba(255,255,255,0.32)';
    g.beginPath();
    g.roundRect(i * bw + 1, (ht - bh) / 2, Math.max(1, bw - 2), bh, 1.5);
    g.fill();
  });
}

const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, ...kids) => {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...kids.flat().filter(Boolean));
  return el;
};

/** A "nice" axis top and step for a maximum value (1, 2 or 5 × a power of ten). */
function niceAxis(max) {
  const raw = Math.max(1, max) / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw);
  return { step, top: Math.ceil(max / step) * step || step };
}

const CSS = `
  .vs { --bg: #111214; --panel: #191a1d; --line: rgba(255,255,255,0.09); --text: #ececf1; --text2: #b4b4bf; --text3: #8a8a96;
    position: fixed; inset: 0; z-index: 300; overflow-y: auto; background: var(--bg); color: var(--text); font: 14px/1.5 system-ui, -apple-system, 'Segoe UI', sans-serif; }
  .vs.compact { inset: auto 16px 16px auto; width: min(380px, calc(100vw - 32px)); max-height: 70vh; border-radius: 12px; border: 1px solid var(--line); box-shadow: 0 20px 60px -10px rgba(0,0,0,0.7); }
  .vs * { box-sizing: border-box; }
  .vs-wrap { max-width: 1240px; margin: 0 auto; padding: 20px 24px 40px; }
  .vs.compact .vs-wrap { padding: 12px; }
  .vs-top { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 18px; }
  .vs-top h1 { font-size: 20px; font-weight: 650; letter-spacing: -0.01em; margin: 0; }
  .vs-top .sub { color: var(--text3); font-size: 13px; }
  .vs-spacer { flex: 1; }
  .vs-btn { height: 36px; padding: 0 12px; display: inline-flex; align-items: center; gap: 6px; border-radius: 8px; border: 1px solid var(--line);
    background: var(--panel); color: var(--text); font: inherit; font-size: 13px; cursor: pointer; }
  .vs-btn:hover { border-color: rgba(255,255,255,0.22); }
  .vs-btn svg { width: 15px; height: 15px; }
  .vs-pill { display: inline-flex; align-items: center; gap: 8px; height: 28px; padding: 0 12px; border-radius: 14px; font-size: 13px; font-weight: 600;
    background: color-mix(in srgb, var(--c) 16%, transparent); color: var(--text); border: 1px solid color-mix(in srgb, var(--c) 50%, transparent); }
  .vs-pill i { width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
  .vs-pill.live i { animation: vs-blink 1.2s ease-in-out infinite; }
  @keyframes vs-blink { 50% { opacity: 0.25; } }
  @media (prefers-reduced-motion: reduce) { .vs-pill.live i { animation: none; } }

  .vs-kpis { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 16px; }
  .vs-kpi { padding: 14px 16px; border-radius: 10px; background: var(--panel); border: 1px solid var(--line); }
  .vs-kpi .k { color: var(--text3); font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 600; }
  .vs-kpi .v { font-size: 26px; font-weight: 650; font-variant-numeric: tabular-nums; margin-top: 4px; line-height: 1.2; }
  .vs-kpi .n { color: var(--text3); font-size: 12px; margin-top: 2px; }

  .vs-grid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 16px; margin-bottom: 16px; }
  .vs-card { border-radius: 10px; background: var(--panel); border: 1px solid var(--line); padding: 16px; min-width: 0; }
  .vs-card h2 { font-size: 13px; font-weight: 650; margin: 0 0 12px; color: var(--text2); text-transform: uppercase; letter-spacing: 0.06em; }
  .vs-card h2 .hint { text-transform: none; letter-spacing: 0; font-weight: 400; color: var(--text3); margin-left: 6px; }

  .vs-now-head { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
  .vs-now-head strong { font-size: 18px; }
  .vs-bar { height: 8px; border-radius: 4px; background: rgba(255,255,255,0.08); overflow: hidden; margin: 12px 0 4px; }
  .vs-bar i { display: block; height: 100%; border-radius: 4px; background: #3987e5; transition: width 0.5s ease; }
  .vs-rows { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 10px 14px; margin-top: 14px; }
  .vs-rows dt { color: var(--text3); font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; padding-top: 3px; }
  .vs-rows dd { margin: 0; font-size: 15px; line-height: 1.55; overflow-wrap: anywhere; }
  .vs-rows dd.te { font-size: 17px; }
  .vs-rows dd.clamp { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; color: var(--text2); }
  .vs-empty { color: var(--text3); padding: 18px 0; }
  .vs-error { padding: 14px; border-radius: 10px; border: 1px solid rgba(208, 59, 59, 0.6); background: rgba(208, 59, 59, 0.1); }
  .vs-error strong { display: block; margin-bottom: 6px; }
  .vs-error p { margin: 6px 0 0; color: var(--text2); }
  .vs-error code { display: block; margin-top: 8px; padding: 8px 10px; border-radius: 6px; background: rgba(0,0,0,0.35); font: 12px/1.5 ui-monospace, Consolas, monospace; overflow-wrap: anywhere; color: #f5b5b5; }
  .vs-error .what { color: var(--text); }
  .vs-i { display: inline-flex; vertical-align: -2px; margin-left: 5px; color: var(--text3); cursor: help; border-radius: 50%; }
  .vs-i svg { width: 13px; height: 13px; }
  .vs-i:hover, .vs-i:focus-visible { color: var(--text); }
  .vs-kpi, .vs-set, .vs-state, .vs-pill { cursor: help; }

  .vs-last { display: flex; align-items: center; gap: 12px; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--line); }
  .vs-play { flex: none; width: 36px; height: 36px; border-radius: 50%; border: 0; display: grid; place-items: center; background: #3987e5; color: #fff; cursor: pointer; }
  .vs-play svg { width: 16px; height: 16px; }
  .vs-last canvas { flex: 1; min-width: 0; height: 36px; cursor: pointer; }

  .vs-chart { position: relative; }
  .vs-chart svg { display: block; width: 100%; height: 220px; overflow: visible; }
  .vs-chart text { fill: var(--text3); font: 11px system-ui, sans-serif; }
  .vs-tip { position: absolute; pointer-events: none; padding: 8px 10px; border-radius: 8px; background: #26272b; border: 1px solid var(--line); font-size: 12px;
    white-space: nowrap; transform: translate(-50%, calc(-100% - 8px)); box-shadow: 0 8px 24px rgba(0,0,0,0.4); }
  .vs-tip b { display: block; font-size: 13px; margin-bottom: 2px; }

  .vs-filters { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; align-items: center; }
  .vs-filters select, .vs-filters input { height: 34px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); color: var(--text); font: inherit; font-size: 13px; padding: 0 10px; }
  .vs-filters input { min-width: 200px; flex: 1; }
  .vs-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .vs-table th { text-align: left; color: var(--text3); font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; padding: 8px 10px; border-bottom: 1px solid var(--line); position: sticky; top: 0; background: var(--panel); }
  .vs-table td { padding: 8px 10px; border-bottom: 1px solid var(--line); vertical-align: top; }
  .vs-table tr:last-child td { border-bottom: 0; }
  .vs-table td.num { font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap; }
  .vs-table .meaning { color: var(--text2); max-width: 420px; }
  .vs-table .tel { color: var(--text3); font-size: 12px; margin-top: 2px; }
  .vs-scroll { max-height: 460px; overflow: auto; }
  .vs-state { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; font-weight: 600; }
  .vs-state svg { width: 14px; height: 14px; color: var(--c); }
  .vs-state::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
  .vs-mini { width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--line); background: transparent; color: var(--text); cursor: pointer; display: grid; place-items: center; }
  .vs-mini svg { width: 14px; height: 14px; }
  .vs-mini:disabled { opacity: 0.3; cursor: default; }
  .vs-sets { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 10px; margin-bottom: 14px; }
  .vs-set { padding: 10px 12px; border-radius: 8px; border: 1px solid var(--line); background: rgba(255,255,255,0.02); }
  .vs-set .t { font-weight: 600; font-size: 13px; }
  .vs-stack { display: flex; height: 6px; border-radius: 3px; overflow: hidden; gap: 2px; margin: 8px 0 6px; background: rgba(255,255,255,0.06); }
  .vs-stack i { display: block; height: 100%; }
  .vs-set .c { color: var(--text3); font-size: 12px; }

  .vs-log { max-height: 220px; overflow: auto; font: 12.5px/1.6 ui-monospace, 'Cascadia Mono', Consolas, monospace; }
  .vs-log div { display: grid; grid-template-columns: 80px minmax(0, 1fr); gap: 10px; padding: 3px 0; border-bottom: 1px solid var(--line); }
  .vs-log span:first-child { color: var(--text3); }

  .vs.compact .vs-kpis { grid-template-columns: repeat(2, 1fr); }
  .vs.compact .vs-hide-compact { display: none; }
  .vs.compact .vs-grid { grid-template-columns: 1fr; }
  @media (max-width: 900px) { .vs-kpis { grid-template-columns: repeat(2, 1fr); } .vs-grid { grid-template-columns: 1fr; } .vs-rows { grid-template-columns: 1fr; } }
`;

export function installVoiceBoard() {
  const style = h('style', {});
  style.textContent = CSS;
  let compact = false;
  let closed = false;
  let timer = 0;
  let ticker = 0;
  let run = null; // the last voice-progress.json read
  let prevRun = null;
  let sets = [];
  let audio = null;
  let playingFile = null;
  const log = []; // { at, text }
  const filter = { set: 'all', state: 'all', lang: 'all', q: '' };

  const root = h('div', { class: 'vs', 'data-devtools': '', role: 'dialog', 'aria-label': 'Voice studio' });
  const wrap = h('div', { class: 'vs-wrap' });
  root.append(wrap);

  const say = (text, at = Date.now()) => {
    log.unshift({ at, text });
    log.length = Math.min(log.length, LOG_MAX);
  };

  // ---- run status, derived from the progress file
  const runKey = () => {
    if (!run) return 'idle';
    const live = ['loading', 'recording', 'writing'].includes(run.phase);
    if (live && Date.now() - (run.updatedAt || 0) > STALL_MS) return 'stalled';
    return RUN_STATE[run.phase] ? run.phase : 'idle';
  };
  const isLive = () => Boolean(RUN_STATE[runKey()].live);

  /**
   * Time left in the run, from the average time per sentence so far (clips differ a lot in length:
   * 3 sentences or 24). With the run's plan (sentences per clip) it covers the whole run; without it
   * (an older recorder) only the clip being recorded, plus how many clips come after.
   */
  function timeLeft() {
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
  function lookup(file) {
    for (const s of sets) {
      const c = s.clips.find((x) => x.file === file);
      if (c) return { set: s, clip: c };
    }
    return null;
  }

  /** Turn changes between two progress reads into log lines. */
  function noteChanges(prev, next) {
    if (!next) return;
    if (!prev || prev.startedAt !== next.startedAt) {
      say(`Run started: ${next.total} clip(s) with ${next.model} (${next.voice})`, next.startedAt);
      for (const f of next.finished || []) say(`Recorded ${nameOf(f.file)}: ${f.seconds} s of speech in ${clock(f.took * 1000)}`);
    } else {
      for (const f of (next.finished || []).slice((prev.finished || []).length)) say(`Recorded ${nameOf(f.file)}: ${f.seconds} s of speech in ${clock(f.took * 1000)}`);
      if (prev.phase !== next.phase) say({ recording: 'Model loaded, recording', writing: 'All clips recorded, saving the list', done: 'Finished: clips listed, the site can play them', failed: `Run failed: ${next.error ? plainError(next.error) : 'see the terminal for the error'}` }[next.phase] || `Phase: ${next.phase}`);
      if (prev.current?.file !== next.current?.file && next.current) say(`Started ${nameOf(next.current.file)}`);
    }
  }
  const nameOf = (file) => {
    const f = lookup(file);
    return f ? `${f.clip.label} (${f.set.title}, ${LANG[f.set.lang]})` : file.split('/').at(-1);
  };

  function play(file) {
    if (audio) audio.pause();
    if (playingFile === file) {
      playingFile = null;
      draw();
      return;
    }
    const a = new Audio(file);
    audio = a;
    playingFile = file;
    a.addEventListener('ended', () => a === audio && ((playingFile = null), draw()));
    a.addEventListener('timeupdate', () => a === audio && paintWave());
    a.play().catch(() => {});
    draw();
  }

  // ---- pieces
  let waveCanvas = null;
  let wavePeaks = null;
  let waveFile = null;
  function paintWave() {
    if (!waveCanvas || !wavePeaks) return;
    const played = audio && playingFile === waveFile && audio.duration ? audio.currentTime / audio.duration : 0;
    drawWave(waveCanvas, wavePeaks, played);
  }

  function header() {
    const key = runKey();
    const st = RUN_STATE[key];
    return h('div', { class: 'vs-top' },
      h('h1', {}, 'Voice studio'),
      h('span', { class: `vs-pill${st.live ? ' live' : ''}`, style: { '--c': st.color }, role: 'status', title: RUN_EXPLAIN[key] }, h('i', {}), st.label),
      run && h('span', { class: 'sub' }, `${run.model} · ${run.voice} · started ${time(run.startedAt)}`),
      h('span', { class: 'vs-spacer' }),
      h('span', { class: 'sub', 'data-checked': '' }, `Checked ${time(Date.now())}`),
      h('button', { class: 'vs-btn', type: 'button', onclick: () => ((compact = !compact), root.classList.toggle('compact', compact), draw()) }, icon(compact ? 'unfold' : 'fold'), compact ? 'Expand' : 'Compact'),
      h('button', { class: 'vs-btn', type: 'button', 'aria-label': 'Close voice studio', onclick: () => close() }, icon('x'), 'Close'));
  }

  function kpis() {
    const finished = run?.finished || [];
    const live = isLive();
    const cur = run?.current;
    const within = cur ? (cur.sentence - 1) / cur.sentences : 0;
    const doneish = (run?.done || 0) + (live ? within : 0);
    const took = finished.reduce((a, f) => a + f.took, 0);
    const spoken = finished.reduce((a, f) => a + f.seconds, 0);
    const end = live ? Date.now() : run?.finishedAt || run?.updatedAt;
    const eta = live ? timeLeft() : null;
    const all = sets.flatMap((s) => s.clips);
    const ready = all.filter((c) => c.state === 'ready').length;
    const kpi = (k, v, n, why, attrs = {}) => h('div', { class: 'vs-kpi', title: why }, h('div', { class: 'k' }, k, info(why)), h('div', { class: 'v', ...attrs }, v), h('div', { class: 'n' }, n));
    return h('div', { class: 'vs-kpis' },
      kpi('This run', run ? `${run.done || 0} / ${run.total}` : '–', run ? `${Math.round((doneish / (run.total || 1)) * 100)}% done` : 'no run yet', EXPLAIN.run),
      kpi('Elapsed', run ? clock(end - run.startedAt) : '–', run ? `since ${time(run.startedAt)}` : '', EXPLAIN.elapsed, live ? { 'data-elapsed': '' } : {}),
      kpi('Time left', live ? (eta ? `~${clock(eta.ms)}` : 'estimating') : run ? 'done' : '–', live ? (eta?.note || 'after the first sentences') : 'estimated from the sentences so far', EXPLAIN.left),
      kpi('Speed', took ? `${(took / spoken).toFixed(1)}×` : '–', 'seconds of work per second of speech', EXPLAIN.speed),
      kpi('Clips ready', `${ready} / ${all.length}`, 'across every set the site plays', EXPLAIN.ready));
  }

  function nowCard() {
    const live = isLive();
    const cur = run?.current;
    const finished = run?.finished || [];
    const last = finished.at(-1);
    let content;
    if (live && run.phase === 'loading') content = h('p', { class: 'vs-empty' }, 'Loading the voice model into memory (3.8 GB). Recording starts in a minute or two.');
    else if (live && cur) {
      const found = lookup(cur.file);
      const pct = ((cur.sentence - 1) / cur.sentences) * 100;
      const te = /[ఀ-౿]/.test(cur.text);
      content = [
        h('div', { class: 'vs-now-head' }, h('strong', {}, found ? found.clip.label : cur.file.split('/').at(-1)),
          h('span', { class: 'sub', style: { color: 'var(--text3)' } }, found ? `${found.set.title} · ${LANG[found.set.lang]}` : ''),
          h('span', { class: 'vs-spacer' }), h('span', { style: { color: 'var(--text2)' }, title: EXPLAIN.sentence }, `Sentence ${cur.sentence} of ${cur.sentences}`)),
        h('div', { class: 'vs-bar', role: 'progressbar', 'aria-valuenow': Math.round(pct), 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: { width: `${pct}%` } })),
        h('dl', { class: 'vs-rows' },
          te && [h('dt', {}, 'Spoken (Telugu)', info(EXPLAIN.spoken)), h('dd', { class: 'te', lang: 'te' }, cur.text)],
          te && [h('dt', {}, 'In English letters', info(EXPLAIN.letters)), h('dd', {}, teluguToLatin(cur.text))],
          !te && [h('dt', {}, 'Spoken'), h('dd', {}, cur.text)],
          found?.clip.meaning && [h('dt', {}, found.set.group === 'parts' ? 'This part in English' : 'Meaning in English', info(found.set.group === 'parts' ? EXPLAIN.partMeaning : EXPLAIN.meaning)),h('dd', { class: found.set.group === 'parts' ? 'clamp' : '' }, found.clip.meaning)]),
      ];
    } else if (runKey() === 'failed' || runKey() === 'stalled') {
      const failed = runKey() === 'failed';
      content = h('div', { class: 'vs-error', role: 'alert' },
        h('strong', {}, failed ? `The last run stopped with an error at ${time(run.finishedAt || run.updatedAt)}` : 'The last run stopped reporting'),
        h('p', {}, failed ? plainError(run.error) : 'Nothing has been heard from it for a few minutes. The terminal may have been closed, or the computer went to sleep.'),
        run.error && h('code', {}, run.error),
        h('p', { class: 'what' }, 'What to do: run the same command again. Clips the site already plays are kept; the ones from this run are recorded again.'));
    } else {
      content = h('p', { class: 'vs-empty' }, run ? `Nothing is recording. The last run ${runKey() === 'done' ? 'finished' : 'ended'} at ${time(run.finishedAt || run.updatedAt)}.` : 'Nothing is recording. Start a run in a terminal, for example: npm run voice -- programming/python/what-is-a-program --te');
    }
    waveCanvas = null;
    let lastRow = null;
    if (last) {
      waveFile = last.file;
      waveCanvas = h('canvas', { onclick: () => play(last.file), title: EXPLAIN.wave });
      const playing = playingFile === last.file;
      lastRow = h('div', { class: 'vs-last' },
        h('button', { class: 'vs-play', type: 'button', 'aria-label': playing ? 'Pause' : 'Play the last recorded clip', onclick: () => play(last.file) }, icon(playing ? 'pause' : 'play')),
        waveCanvas,
        h('div', { style: { flex: 'none', textAlign: 'right' } }, h('div', {}, h('strong', {}, lookup(last.file)?.clip.label || last.file.split('/').at(-1))), h('div', { style: { color: 'var(--text3)', fontSize: '12px' } }, `last recorded · ${last.seconds} s`)));
      const url = last.file;
      peaksOf(url, 120).then((p) => {
        if (closed || waveFile !== url) return;
        wavePeaks = p;
        paintWave();
      });
    }
    return h('div', { class: 'vs-card' }, h('h2', {}, 'Now recording', info(EXPLAIN.now)), content, lastRow);
  }

  function chartCard() {
    const finished = run?.finished || [];
    const queue = run?.queue || [];
    const wrapEl = h('div', { class: 'vs-chart' });
    const card = h('div', { class: 'vs-card vs-hide-compact' }, h('h2', {}, 'Recording time per clip', info(EXPLAIN.chart), h('span', { class: 'hint' }, 'this run · hover a bar for details')), wrapEl);
    if (!queue.length) {
      wrapEl.append(h('p', { class: 'vs-empty' }, 'The chart fills in as clips finish.'));
      return card;
    }
    const W = 560;
    const H = 220;
    const pad = { l: 40, r: 8, t: 10, b: 28 };
    const byFile = new Map(finished.map((f) => [f.file, f]));
    const { step, top } = niceAxis(Math.max(...finished.map((f) => f.took), 10));
    const iw = W - pad.l - pad.r;
    const ih = H - pad.t - pad.b;
    const bw = iw / queue.length;
    const y = (v) => pad.t + ih - (v / top) * ih;
    const tip = h('div', { class: 'vs-tip', hidden: true });
    const grid = [];
    for (let v = 0; v <= top + 1e-9; v += step) {
      grid.push(svg('line', { x1: pad.l, x2: W - pad.r, y1: y(v), y2: y(v), stroke: v === 0 ? '#383835' : '#2c2c2a', 'stroke-width': 1 }));
      grid.push(svg('text', { x: pad.l - 6, y: y(v) + 4, 'text-anchor': 'end' }, clock(v * 1000)));
    }
    const bars = queue.map((file, i) => {
      const f = byFile.get(file);
      const x = pad.l + i * bw + 1;
      const w = Math.max(2, bw - 2); // 2px surface gap between bars
      const label = lookup(file)?.clip.id || file.split('/').at(-1).replace('.mp3', '');
      const recordingNow = run?.current?.file === file && isLive();
      const show = (e) => {
        const box = wrapEl.getBoundingClientRect();
        tip.hidden = false;
        fill(tip, h('b', {}, lookup(file)?.clip.label || label),
          f ? `Took ${clock(f.took * 1000)} for ${f.seconds} s of speech (${(f.took / f.seconds).toFixed(1)}×)` : recordingNow ? 'Recording now' : 'Waiting in the queue');
        tip.style.left = `${e.clientX - box.left}px`;
        tip.style.top = `${e.clientY - box.top}px`;
      };
      const hit = svg('rect', { x: pad.l + i * bw, y: pad.t, width: bw, height: ih, fill: 'transparent' });
      const g = svg('g', { style: 'cursor: default' },
        f ? svg('path', { d: roundedTop(x, y(f.took), w, pad.t + ih - y(f.took), Math.min(4, w / 2)), fill: '#3987e5' })
          : svg('rect', { x, y: pad.t + ih - 3, width: w, height: 3, rx: 1.5, fill: recordingNow ? '#3987e5' : '#2c2c2a' }),
        queue.length <= 24 && svg('text', { x: x + w / 2, y: H - 10, 'text-anchor': 'middle' }, label),
        hit);
      g.addEventListener('pointermove', show);
      g.addEventListener('pointerleave', () => (tip.hidden = true));
      return g;
    });
    wrapEl.append(svg('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': 'Recording time per clip in this run' }, grid, bars), tip);
    return card;
  }

  /** A bar whose top corners are rounded and whose base sits square on the baseline. */
  function roundedTop(x, yTop, w, hgt, r) {
    if (hgt <= 0) return '';
    r = Math.min(r, hgt);
    return `M${x},${yTop + hgt}V${yTop + r}Q${x},${yTop} ${x + r},${yTop}H${x + w - r}Q${x + w},${yTop} ${x + w},${yTop + r}V${yTop + hgt}Z`;
  }

  function setsCard() {
    const recording = isLive() ? run?.current?.file : null;
    const rows = sets.flatMap((s) => s.clips.map((c) => ({ s, c, state: c.file === recording ? 'recording' : c.state })));
    const shown = rows.filter(({ s, c, state }) =>
      (filter.set === 'all' || filter.set === s.title) && (filter.lang === 'all' || filter.lang === s.lang) && (filter.state === 'all' || filter.state === state)
      && (!filter.q || `${c.label} ${c.meaning} ${c.telugish}`.toLowerCase().includes(filter.q.toLowerCase())));
    const titles = [...new Set(sets.map((s) => s.title))];
    const sel = (key, options) => h('select', { 'aria-label': key, onchange: (e) => ((filter[key] = e.target.value), draw()) },
      options.map(([v, label]) => h('option', { value: v, selected: filter[key] === v ? '' : null }, label)));
    const summary = h('div', { class: 'vs-sets' }, sets.map((s) => {
      const n = { ready: 0, waiting: 0, missing: 0 };
      for (const c of s.clips) n[c.state]++;
      return h('div', { class: 'vs-set', title: EXPLAIN.set },
        h('div', { class: 't' }, `${s.title} · ${LANG[s.lang]}`),
        h('div', { class: 'vs-stack', role: 'img', 'aria-label': `${n.ready} ready, ${n.waiting} waiting, ${n.missing} missing` },
          ['ready', 'waiting'].map((k) => n[k] && h('i', { style: { width: `${(n[k] / s.clips.length) * 100}%`, background: STATE[k].color } }))),
        h('div', { class: 'c' }, `${n.ready} ready · ${n.waiting} waiting · ${n.missing} missing${s.engine ? ` · ${s.engine}` : ''}`));
    }));
    return h('div', { class: 'vs-card vs-hide-compact', style: { marginBottom: '16px' } },
      h('h2', {}, 'All clips', info(EXPLAIN.clips), h('span', { class: 'hint' }, `${shown.length} of ${rows.length} shown`)),
      summary,
      h('div', { class: 'vs-filters' },
        sel('set', [['all', 'All sets'], ...titles.map((t) => [t, t])]),
        sel('lang', [['all', 'All languages'], ['en', 'English'], ['te', 'Telugu']]),
        sel('state', [['all', 'Any state'], ...Object.entries(STATE).map(([k, v]) => [k, v.label])]),
        h('input', { type: 'search', placeholder: 'Search clips or meanings…', 'aria-label': 'Search clips', value: filter.q, oninput: (e) => ((filter.q = e.target.value), draw(true)) })),
      h('div', { class: 'vs-scroll' }, h('table', { class: 'vs-table' },
        h('thead', {}, h('tr', {},
          h('th', {}, 'State', info(EXPLAIN.state)), h('th', {}, 'Clip'), h('th', {}, 'Set'), h('th', {}, 'Language'),
          h('th', {}, 'Meaning (English)'), h('th', {}, 'Length', info(EXPLAIN.length)), h('th', {}, ''))),
        h('tbody', {}, shown.map(({ s, c, state }) => {
          const st = STATE[state];
          return h('tr', {},
            h('td', {}, h('span', { class: 'vs-state', style: { '--c': st.color }, title: EXPLAIN.state }, st.label)),
            h('td', {}, c.label),
            h('td', {}, s.title),
            h('td', {}, LANG[s.lang]),
            h('td', { class: 'meaning' }, c.meaning, c.telugish && h('div', { class: 'tel', title: EXPLAIN.telugish }, `Telugish: ${c.telugish}`)),
            h('td', { class: 'num' }, c.seconds ? `${c.seconds} s` : '–'),
            h('td', {}, h('button', { class: 'vs-mini', type: 'button', disabled: state === 'missing' || state === 'recording' ? '' : null, 'aria-label': `Play ${c.label}`, title: 'Play', onclick: () => play(c.file) }, icon(playingFile === c.file ? 'pause' : 'play'))));
        })))));
  }

  function logCard() {
    return h('div', { class: 'vs-card vs-hide-compact' }, h('h2', {}, 'Event log', info(EXPLAIN.log)),
      log.length ? h('div', { class: 'vs-log', role: 'log' }, log.map((e) => h('div', {}, h('span', {}, time(e.at)), h('span', {}, e.text)))) : h('p', { class: 'vs-empty' }, 'Events appear here as a run goes.'));
  }

  // ---- render
  function draw(keepFocus = false) {
    const focused = keepFocus && document.activeElement?.closest('.vs') ? document.activeElement.getAttribute('aria-label') : null;
    const scroll = root.querySelector('.vs-scroll')?.scrollTop || 0;
    fill(wrap, header(), kpis(), h('div', { class: 'vs-grid' }, nowCard(), chartCard()), setsCard(), logCard());
    const sc = root.querySelector('.vs-scroll');
    if (sc) sc.scrollTop = scroll;
    if (focused) {
      const el = root.querySelector(`[aria-label="${focused}"]`);
      if (el) {
        el.focus();
        if (el.setSelectionRange) el.setSelectionRange(el.value.length, el.value.length);
      }
    }
    paintWave();
  }

  async function refresh() {
    if (closed) return;
    const [progress, checked] = await Promise.all([json('voice-progress.json'), Promise.all(clipSets().map(check))]);
    if (closed) return;
    sets = checked;
    prevRun = run;
    run = progress;
    noteChanges(prevRun, run);
    // Don't redraw under someone typing in the search box, or while they read a hover explanation
    // (a redraw would replace the element and close it); the next check catches up.
    const reading = [...root.querySelectorAll(':hover')].some((el) => el.dataset.tip || el.closest('.vs-chart'));
    if (!document.activeElement?.closest('.vs-filters') && !reading) draw();
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    clearInterval(ticker);
    if (closed || document.hidden) return;
    timer = setTimeout(refresh, isLive() ? POLL_LIVE_MS : POLL_IDLE_MS);
    if (isLive()) {
      // Only the elapsed clock ticks between checks.
      ticker = setInterval(() => {
        const el = root.querySelector('[data-elapsed]');
        if (el && run) el.textContent = clock(Date.now() - run.startedAt);
      }, 1000);
    }
  }
  const onVisible = () => (document.hidden ? (clearTimeout(timer), clearInterval(ticker)) : refresh());
  const onKey = (e) => e.key === 'Escape' && !compact && !e.target.closest?.('input, select') && close();
  const onResize = () => paintWave();

  function close() {
    closed = true;
    clearTimeout(timer);
    clearInterval(ticker);
    document.removeEventListener('visibilitychange', onVisible);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onResize);
    if (audio) audio.pause();
    root.remove();
    style.remove();
  }

  document.head.append(style);
  document.body.append(root);
  document.addEventListener('visibilitychange', onVisible);
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', onResize);
  draw();
  refresh();
  return close;
}
