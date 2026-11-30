// Mission Control: a Mars rover game that teaches what programming is.
//
//   ```kv-rover
//   ```
//
// Four missions each teach one part of the definition of programming. The player builds a
// program, runs it on a realistic 3D Mars landscape, and unlocks that part of the definition by
// answering a checkpoint question. A final round rebuilds the whole definition from memory and
// shows the player's own program written in Python.
//
// Learning design (see docs/LEARN_PLAN.md):
//   • Learn by doing first, then name the idea (the checkpoint follows the mission).
//   • The mission brief lives in the left panel. After a win, the checkpoint slides up in a glass
//     panel over the game, never a blocking pop-up: Hide folds it to a pill, the player keeps
//     playing and answers when ready. Mission tabs in the header jump anywhere.
//   • Mission 2 is a Parsons problem: the right commands, in the wrong order.
//   • Mission 3 lets plain English fail before the real commands are introduced.
//   • Mission 4 removes live control (a 20-minute signal delay) and asks the player to predict
//     where the rover will stop before it runs: predict, then observe, then explain.
//   • Nothing plays by itself; a pulsing hint shows what to do next. No points or stars.
//   • "Show me how" plays an animated demo with a ghost cursor driving the real controls.
//   • The page opens on a light cover (the "facade" pattern): nothing heavy loads until the player
//     presses Play or How to play. Pointing at Play starts fetching the 3D code early.
//   • Starting a mission opens focus mode: the game fills the screen and the page is locked,
//     so nothing scrolls or jumps while playing. Esc returns to the page.
//   • Full keyboard control (see KEYS below), and on-screen game controls on the 3D view: an arrow
//     pad that adds commands in every mission, plus Run / Step / Reset buttons.
//   • Focus mode lays out mission | 3D view | telemetry; demo captions ride beside the cursor.
//   • Words a beginner may not know are underlined (js/words.js); a Words tab lists them all.
//   • All text comes from ./rover/strings.js in English or Telugish (the top bar switch,
//     js/i18n.js). Switching language re-renders the game in place; progress is kept.
//
// The rules live in ./rover/missions.js (unit-tested); the 3D world in ./rover/scene.js, loaded
// only when the game scrolls into view.

import { h, fill, icon } from '../core/ui.js';
import { frameLoop, ACTIVE, IDLE } from '../engine/loop.js';
import { createFlights } from '../engine/flight.js';
import { MISSIONS, definition, localizeMission, simulate, route, parseProgram, toPython, report } from './rover/missions.js';
import { STRINGS } from './rover/strings.js';
import { translator, getLang, htmlLang, setLang } from '../core/i18n.js';
import { createDirector, Interrupted } from './rover/demo.js';
import { TEACH, IDEA, clipId, ideaClipId } from './rover/teach.js';
import { createIdeaStage } from './rover/ideas.js';
import { textKey } from '../core/lesson.js';
import { renderMarkdown } from '../core/markdown.js';
import { vault, inLang } from '../core/store.js';
import { hydrate } from './blocks.js';

/** The reading notes for each mission (content/programming/mission-control/). */
// A mission's notes: the level note with `level: rover` and `mission: n` (wherever it lives).
const missionNote = (i) => vault.notes.find((n) => n.level === 'rover' && n.mission === i + 1) || null;
import { termify, termButton, isSeen } from '../overlays/words.js';
import { GLOSSARY, BY_ID, wordText } from '../data/glossary.js';

// Words this game underlines, for its Words list (see js/glossary.js).
const WORDS = GLOSSARY.filter((g) => g.tags?.includes('rover')).map((g) => g.id);

const t = translator(STRINGS);
const KEY_GLYPHS = ['↑ ← →', '⌫', 'Enter', 'Space', 'R', 'V', '+ −', '?', 'E', 'N', 'Esc']; // labels: t('keys')
const KEY_FOR = { forward: '↑', left: '←', right: '→' };
/** A real keyboard is likely (mouse or trackpad). Phones and tablets get no keyboard advice. */
const hasKeyboard = () => Boolean(globalThis.matchMedia?.('(hover: hover) and (pointer: fine)').matches);

const CMD = {
  forward: { label: 'forward()', ico: 'arrowUp' },
  left: { label: 'left()', ico: 'turnLeft' },
  right: { label: 'right()', ico: 'turnRight' },
};
const CC_KEY = 'kvx-cc'; // Explain's subtitles: '1' when on
const SPEEDS = [{ ms: 820 }, { ms: 500 }, { ms: 260 }]; // labels: t('speeds')

// ---------------------------------------------------------------- sound

function createSound() {
  let ctx = null;
  let on = true;
  try {
    on = localStorage.getItem('knowverse.sound') !== 'off';
  } catch {
    /* storage blocked: keep the default */
  }
  const tone = (f, d = 0.08, type = 'square', vol = 0.04, slide = 0) => {
    if (!on) return;
    try {
      ctx ??= new (window.AudioContext || window.webkitAudioContext)();
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + d + 0.02);
    } catch {
      /* audio unavailable */
    }
  };
  return {
    get on() {
      return on;
    },
    toggle() {
      on = !on;
      try {
        localStorage.setItem('knowverse.sound', on ? 'on' : 'off');
      } catch {
        /* ignore */
      }
      return on;
    },
    add: () => tone(660, 0.05, 'square', 0.022),
    remove: () => tone(330, 0.05, 'square', 0.022),
    move: () => tone(170, 0.18, 'sawtooth', 0.018, 120),
    turn: () => tone(420, 0.09, 'triangle', 0.035, 560),
    crash: () => (tone(140, 0.4, 'sawtooth', 0.08, 40), tone(90, 0.3, 'square', 0.04, 30)),
    error: () => tone(170, 0.22, 'square', 0.045, 110),
    pick: () => (tone(880, 0.08, 'sine', 0.06), setTimeout(() => tone(1320, 0.14, 'sine', 0.05), 70)),
    win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.05), i * 110)),
    unlock: () => (tone(784, 0.1, 'triangle', 0.06), setTimeout(() => tone(1175, 0.3, 'triangle', 0.06), 90)),
    tick: () => tone(1400, 0.012, 'sine', 0.012),
  };
}

// ---------------------------------------------------------------- the game

/**
 * @param {HTMLElement} el
 * @param {string} [src]  The block's text (unused: the game needs no settings).
 * @param {{ mission: number, onProgress?: (part: 'idea'|'try'|'quiz') => void, onFinish?: () => void, onExit?: () => void }} [level]
 *   Level mode (a level of the journey, js/kit/journey/level.js): the game opens on one mission
 *   (index), across the window, and plays Explain at once; mission tabs are hidden; it reports
 *   each part for the level's stars (Explain watched, flag reached, checkpoint answered), its last
 *   button finishes the level, and leaving the game goes back to the journey map.
 */
export function mountRover(el, src = '', level = null) {
  const sfx = createSound();
  const listeners = new AbortController();
  const timers = new Set();
  const later = (fn, ms) => {
    const id = setTimeout(() => (timers.delete(id), fn()), ms);
    timers.add(id);
  };

  let scene = null;
  let disposed = false;
  let mi = 0; // mission index
  let program = []; // commands in the program (build and order modes)
  let pool = []; // unplaced commands (order mode)
  let code = '';
  let runs = 0;
  let exec = null; // { sim, i, lineOf, cmds, lines }
  let busy = false;
  let won = false;
  let lastResult = null;
  let prediction = null;
  let speed = 1;
  let view = 'mission';
  let finalProgram = [];
  let bubbleTimer = 0;
  let focused = false; // focus mode: the game fills the screen
  let placeholder = null; // keeps the game's place in the page while it is in focus mode
  let demoing = false;
  let cancelPick = null; // ends a pending mission 4 prediction
  const arriving = new Set(); // program slots whose command is still flying in (shown when it lands)
  const unlocked = new Set(); // missions whose checkpoint was answered
  const solved = new Set(); // missions where the rover reached the flag
  let dockKind = null; // 'check' while the checkpoint panel has content, else null
  let dockPillText = '';
  let played = false; // the player has watched the demo or started building (stops the "Show me how" pulse)
  let started = false; // the player has left the cover; until then nothing heavy is loaded
  let sceneReady = null; // resolves once the 3D world is on screen (or has failed)

  // ---------------------------------------------------------------- layout
  const tabs = h('nav', { class: 'kvx-tabs' });
  const viewBtn = h('button', { class: 'kvx-tool', type: 'button', onclick: () => setView(view === 'mission' ? 'plan' : 'mission') });
  const soundBtn = h('button', { class: 'kvx-tool', type: 'button', onclick: () => (sfx.toggle(), renderTools()) });
  const pathBtn = h('button', { class: 'kvx-tool', type: 'button', onclick: () => togglePath() });
  let showPath = true; // draw where the program will drive (remembered)
  try {
    showPath = localStorage.getItem('knowverse.path') !== 'off';
  } catch {
    /* storage blocked: keep the default */
  }
  let subtitlesOn = (() => {
    try {
      return localStorage.getItem(CC_KEY) === '1';
    } catch {
      return false;
    }
  })(); // Explain's subtitles (CC), see toggleSubtitles()
  let pathKey = ''; // what the drawn route was made from, so it is only rebuilt when that changes
  const helpBtn = h('button', { class: 'kvx-tool', type: 'button', onclick: () => runDemo() });
  const teachBtn = h('button', { class: 'kvx-tool', type: 'button', onclick: () => runTeach() });
  const notesBtn = h('button', { class: 'kvx-tool', type: 'button', onclick: () => setNotesOpen(!notesOpen) });
  // The notes panel: slides in from the right, expands to fill the game for reading.
  const notesTitle = h('h3', { class: 'kvx-notes-title' });
  const notesKicker = h('span', { class: 'kvx-notes-kicker' });
  const notesExpand = h('button', { class: 'kvx-notes-btn', type: 'button', onclick: () => setNotesFull(!notesFull) });
  const notesClose = h('button', { class: 'kvx-notes-btn', type: 'button', onclick: () => setNotesOpen(false) });
  const notesBody = h('div', { class: 'kvx-notes-body prose' });
  const notesPanel = h('aside', { class: 'kvx-notes', 'data-overlay': '', inert: true },
    h('header', { class: 'kvx-notes-head' }, h('div', { class: 'kvx-notes-names' }, notesKicker, notesTitle), notesExpand, notesClose),
    notesBody);
  let notesOpen = false;
  let notesFull = false;
  let notesFor = ''; // which mission and language the panel shows
  let unhydrateNotes = null;
  const focusBtn = h('button', { class: 'kvx-tool', type: 'button', onclick: () => (focused ? exitFocus() : enterFocus()) });
  const fullBtn = h('button', { class: 'kvx-tool', type: 'button', onclick: () => toggleFullscreen() });
  // In focus mode the game covers the top bar, so it carries its own language switch.
  const langBtn = h('button', { class: 'kvx-tool', type: 'button', onclick: () => setLang(getLang() === 'te' ? 'en' : 'te') });
  let demoBeat = 0;
  const demoStep = h('span', { class: 'kvx-demo-step' });
  const demoText = h('span', { class: 'kvx-demo-text' });
  const demoPrevBtn = h('button', { class: 'kvx-btn small', type: 'button', onclick: () => demoBeat > 0 && director.prev() });
  const demoPauseBtn = h('button', { class: 'kvx-btn small', type: 'button', onclick: () => director.togglePause() });
  const demoNextBtn = h('button', { class: 'kvx-btn small', type: 'button', onclick: () => director.next() });
  const DEMO_MODES = ['normal', 'slow', 'step'];
  const demoSpeedBtn = h('button', {
    class: 'kvx-btn small',
    type: 'button',
    onclick: () => {
      const next = DEMO_MODES[(DEMO_MODES.indexOf(director.mode) + 1) % DEMO_MODES.length];
      director.setMode(next);
    },
  });
  const demoSkip = h('button', { class: 'kvx-btn small', type: 'button', onclick: () => stopDemo() });
  const demoTag = h('b', {}, 'DEMO'); // DEMO, or EXPLAIN for the teacher walk-through
  const demoBar = h('div', { class: 'kvx-demo' }, demoTag, demoStep, demoText, demoPrevBtn, demoPauseBtn, demoNextBtn, demoSpeedBtn, demoSkip);
  // On-screen game controls, like a mobile game: an arrow pad that adds commands, and action buttons.
  const padBtn = (cls, ico, fn) => h('button', { class: cls, type: 'button', onclick: fn }, icon(ico));
  const padKeys = {
    forward: padBtn('up', 'arrowUp', (e) => addCommand('forward', e.currentTarget)),
    left: padBtn('left', 'turnLeft', (e) => addCommand('left', e.currentTarget)),
    right: padBtn('right', 'turnRight', (e) => addCommand('right', e.currentTarget)),
  };
  const padUndo = padBtn('down', 'undo', () => undoCommand());
  const pad = h('div', { class: 'kvx-pad', role: 'group' }, h('i', { class: 'kvx-pad-hub' }), padKeys.forward, padKeys.left, padKeys.right, padUndo);
  const runFab = padBtn('kvx-fab run', 'play', () => runAll());
  const stepFab = padBtn('kvx-fab', 'skip', () => runStep());
  const resetFab = padBtn('kvx-fab', 'reset', () => resetRun());
  const actionPad = h('div', { class: 'kvx-act' }, resetFab, stepFab, runFab);
  const zoomInBtn = padBtn('', 'plus', () => scene?.zoomBy(0.8));
  const zoomOutBtn = padBtn('', 'minus', () => scene?.zoomBy(1.25));
  const recenterBtn = padBtn('', 'target', () => scene?.recenter());
  const hud = h('div', { class: 'kvx-hud' }, zoomInBtn, zoomOutBtn, recenterBtn);
  const def = h('p', { class: 'kvx-def-line' });
  const defNote = h('small', {});
  const viewport = h('div', { class: 'kvx-viewport' });
  const posterText = h('span', {});
  const poster = h('div', { class: 'kvx-poster' }, h('div', { class: 'kvx-poster-glow' }), posterText);
  const bubble = h('div', { class: 'kvx-bubble', role: 'status' });
  const signal = h('div', { class: 'kvx-signal' });
  const flash = h('div', { class: 'kvx-flash' });
  const pickBar = h('div', { class: 'kvx-pick' });
  const legend = { flag: h('span', {}), sample: h('span', {}), rock: h('span', {}) };
  const stage = h('div', { class: 'kvx-stage' }, viewport, poster, flash, bubble, signal, pickBar, hud, pad, actionPad, demoBar,
    h('div', { class: 'kvx-legend' },
      h('span', {}, h('i', { class: 'kvx-key flag' }), legend.flag),
      h('span', {}, h('i', { class: 'kvx-key sample' }), legend.sample),
      h('span', {}, h('i', { class: 'kvx-key rock' }), legend.rock)));
  const missionKicker = h('div', { class: 'kvx-kicker' });
  const missionTitle = h('h3', { class: 'kvx-title' });
  const missionBrief = h('p', { class: 'kvx-brief' });
  const missionNoteText = h('span', {});
  const missionNote = h('p', { class: 'kvx-note' }, icon('clock'), missionNoteText);
  const howBtn = h('button', { class: 'kvx-btn small kvx-how', type: 'button', onclick: () => runDemo() });
  const controls = h('div', { class: 'kvx-controls' });
  const runBtn = h('button', { class: 'kvx-run', type: 'button', onclick: () => runAll() });
  const stepBtn = h('button', { class: 'kvx-btn', type: 'button', onclick: () => runStep() });
  const resetBtn = h('button', { class: 'kvx-btn', type: 'button', onclick: () => resetRun() });
  const speedText = h('span', {});
  const speedLabel = h('span', { class: 'kvx-speed-label' });
  const speedInput = h('input', { type: 'range', min: '0', max: '2', step: '1', value: String(speed), oninput: (e) => ((speed = Number(e.target.value)), (speedLabel.textContent = t('speeds')[speed])) });
  const keysStrip = h('div', { class: 'kvx-keys' });
  const log = h('div', { class: 'kvx-log', role: 'log', 'aria-live': 'polite' });
  const side = h('div', { class: 'kvx-side' },
    missionKicker, missionTitle, missionBrief, missionNote, howBtn, controls,
    h('div', { class: 'kvx-runrow' }, runBtn, stepBtn, resetBtn),
    h('label', { class: 'kvx-speed' }, speedText, speedInput, speedLabel),
    keysStrip);
  let teleMode = 'log';
  let logScope = new Set(); // underline each word once per log
  const teleLabel = h('div', { class: 'kvx-hint tele' });
  const wordsLabel = h('div', { class: 'kvx-hint words' });
  const teleSwitch = h('button', { class: 'kvx-switch', type: 'button', onclick: () => showTele(teleMode === 'log' ? 'words' : 'log') });
  const wordsList = h('ul', { class: 'kvx-words' });
  const tele = h('aside', { class: 'kvx-tele' }, h('div', { class: 'kvx-tele-head' }, teleLabel, wordsLabel, teleSwitch), log, wordsList);
  // While a demo plays, this catches clicks so the player cannot fight the ghost cursor.
  const shield = h('div', { class: 'kvx-shield' });
  // Mission and controls on the left, the 3D view in the centre, telemetry on the right.
  // Explain's lesson rail: while Explain runs it takes telemetry's place and shows the three acts
  // (the idea, the screen, your turn) and what the teacher is saying.
  const railTitle = h('h3', { class: 'kvx-rail-title' });
  const railActs = h('ol', { class: 'kvx-rail-acts' });
  const railStep = h('span', { class: 'kvx-rail-step' });
  const railText = h('p', { class: 'kvx-rail-text', 'aria-live': 'polite' });
  const rail = h('aside', { class: 'kvx-rail', 'aria-label': 'Explain' },
    h('span', { class: 'kvx-rail-kicker' }), railTitle, railActs,
    h('div', { class: 'kvx-rail-now' }, railStep, railText),
    h('p', { class: 'kvx-rail-hint' }));
  const main = h('div', { class: 'kvx-main' }, side, stage, tele, rail, shield);
  // The teaching stage: Explain's first act draws the idea here, over the 3D view.
  const ideaStage = createIdeaStage(main);
  // The checkpoint panel: glass, slides up over the game, folds to a pill. Never blocks play.
  const dockKicker = h('span', { class: 'kvx-dock-kicker' });
  const dockTitle = h('h3', { class: 'kvx-dock-title' });
  const dockToggle = h('button', { class: 'kvx-dock-toggle', type: 'button', onclick: () => setDockOpen(false) });
  const dockBody = h('div', { class: 'kvx-dock-body' });
  const dock = h('section', { class: 'kvx-dock' },
    h('header', { class: 'kvx-dock-head' }, h('div', {}, dockKicker, dockTitle), dockToggle),
    dockBody);
  const dockPill = h('button', { class: 'kvx-dock-pill', type: 'button', onclick: () => setDockOpen(true) });
  const final = h('div', { class: 'kvx-final' });
  const brand = h('div', { class: 'kvx-brand' });
  // The cover: what the page shows before the player asks for the game.
  const coverKicker = h('span', { class: 'kvx-cover-kicker' });
  const coverTitle = h('h3', { class: 'kvx-cover-title' });
  const coverText = h('p', { class: 'kvx-cover-text' });
  const coverPlay = h('button', { class: 'kvx-run kvx-cover-play', type: 'button', onclick: () => startGame() });
  const coverHow = h('button', { class: 'kvx-btn', type: 'button', onclick: () => runDemo() });
  const coverNote = h('p', { class: 'kvx-cover-note' });
  const cover = h('div', { class: 'kvx-cover' },
    h('div', { class: 'kvx-cover-art', 'aria-hidden': 'true' }, h('i', { class: 'sun' }), h('i', { class: 'ridge far' }), h('i', { class: 'ridge near' }), h('i', { class: 'flag' })),
    h('div', { class: 'kvx-cover-body' }, coverKicker, coverTitle, coverText, h('div', { class: 'kvx-actions' }, coverPlay, coverHow), coverNote));
  // Pointing at Play (or tabbing to it) fetches the 3D code in advance, so the click feels instant.
  const warm = () => import('./rover/scene.js').catch(() => {});
  coverPlay.addEventListener('pointerenter', warm, { once: true });
  coverPlay.addEventListener('focus', warm, { once: true });

  const root = h('div', { class: 'kvx covered', tabindex: '-1' },
    h('header', { class: 'kvx-head' },
      brand,
      tabs,
      h('div', { class: 'kvx-head-right' }, teachBtn, notesBtn, helpBtn, viewBtn, pathBtn, soundBtn, langBtn, fullBtn, focusBtn)),
    h('div', { class: 'kvx-def' }, defNote, def),
    main, dock, dockPill, final, notesPanel, cover);
  el.append(root);
  const director = createDirector(root);
  const flights = createFlights(root, { className: 'kvx-fly' }); // commands gliding into the program
  let lastDebrief = null; // [sim, run] of the checkpoint on show, to redraw it in another language

  // ---------------------------------------------------------------- rendering helpers

  const m = () => localizeMission(MISSIONS[mi], getLang());
  const tip = (el, text) => {
    el.title = text;
    el.setAttribute('aria-label', text);
  };

  /** Every fixed piece of text, in the current language. */
  function renderStatic() {
    root.lang = htmlLang();
    // The logo stays plain text: underlined words belong in sentences, not in a logo.
    fill(brand, t('brand'), h('b', {}, t('brandSub')));
    tabs.setAttribute('aria-label', t('missions'));
    fill(helpBtn, icon('play'), t('howToPlay'));
    helpBtn.title = t('howTitle');
    fill(teachBtn, icon('learn'), t('teachBtn'));
    teachBtn.title = t('teachTitle');
    fill(notesBtn, icon('book'), t('notesBtn'));
    notesBtn.title = t('notesTitle');
    notesKicker.textContent = t('notesKicker');
    fill(notesClose, icon('x'));
    notesClose.title = notesClose.ariaLabel = t('notesClose');
    notesPanel.setAttribute('aria-label', t('notesTitle'));
    drawNotesExpand();
    fill(langBtn, icon('globe'), t('langSwitch'));
    langBtn.title = t('langSwitchTitle');
    fill(fullBtn, icon('fit'), t('fullScreen'));
    fullBtn.title = t('fullTitle');
    viewBtn.title = t('viewTitle');
    soundBtn.title = t('soundTitle');
    demoText.textContent = t('followCursor');
    demoPrevBtn.textContent = t('demoPrev');
    demoNextBtn.textContent = t('demoNext');
    demoSpeedBtn.title = t('demoSpeedTitle');
    demoSkip.textContent = t('skipEsc');
    director.setHints({ paused: t('demoPausedHint'), step: t('demoStepHint'), hover: t('demoHoverHint') });
    syncDemoControls();
    tip(padKeys.forward, t('padAdd', 'forward', '↑'));
    tip(padKeys.left, t('padAdd', 'left', '←'));
    tip(padKeys.right, t('padAdd', 'right', '→'));
    tip(padUndo, t('padUndo'));
    pad.setAttribute('aria-label', t('padGroup'));
    tip(stepFab, t('stepFab'));
    tip(resetFab, t('resetFab'));
    tip(zoomInBtn, t('zoomIn'));
    tip(zoomOutBtn, t('zoomOut'));
    tip(recenterBtn, t('recenter'));
    defNote.textContent = t('defNote');
    def.title = t('defNote');
    posterText.textContent = 'failed' in poster.dataset ? t('noScene') : t('landing');
    legend.flag.textContent = t('legendFlag');
    legend.sample.textContent = t('legendSample');
    legend.rock.textContent = t('legendRock');
    fill(missionNoteText, termify(t('missionNote')));
    fill(howBtn, icon('play'), t('showMe'));
    howBtn.title = t('showMeTitle');
    fill(stepBtn, icon('skip'), t('step'));
    stepBtn.title = t('stepTitle');
    fill(resetBtn, icon('reset'), t('reset'));
    resetBtn.title = t('resetTitle');
    speedText.textContent = t('speed');
    speedInput.setAttribute('aria-label', t('speedAria'));
    speedLabel.textContent = t('speeds')[speed];
    keysStrip.setAttribute('aria-label', t('keysAria'));
    fill(keysStrip, KEY_GLYPHS.map((k, i) => h('span', {}, h('kbd', {}, k), t('keys')[i])));
    // Short labels so the panel header fits in one line at any width; the longer line is the hover text.
    fill(teleLabel, termify(t('telemetry')));
    teleLabel.title = t('teleLabel');
    wordsLabel.textContent = t('words');
    wordsLabel.title = t('wordsLabel');
    fill(dockToggle, t('hide'), icon('chevron'));
    dockToggle.title = t('hideTitle');
    dock.setAttribute('aria-label', t('checkpointAria'));
    coverKicker.textContent = t('coverKicker');
    fill(coverTitle, t('coverTitle'));
    fill(coverText, termify(t('coverText')));
    fill(coverPlay, icon('play'), t('coverPlay'));
    fill(coverHow, icon('eye'), t('howToPlay'));
    coverNote.textContent = t('coverNote');
  }

  function renderTools() {
    fill(viewBtn, icon(view === 'mission' ? 'eye' : 'globe'), view === 'mission' ? t('view3d') : t('planView'));
    fill(soundBtn, icon(sfx.on ? 'sparkles' : 'x'), sfx.on ? t('soundOn') : t('soundOff'));
    viewBtn.classList.toggle('on', view === 'plan');
    soundBtn.classList.toggle('on', sfx.on);
    // Mission 4 is about working the route out in your head, so the preview stays off there.
    const hidden = Boolean(m().delay);
    fill(pathBtn, icon('arrowRight'), showPath && !hidden ? t('pathOn') : t('pathOff'));
    pathBtn.classList.toggle('on', showPath && !hidden);
    pathBtn.disabled = hidden;
    pathBtn.title = hidden ? t('pathHidden') : t('pathTitle');
    fill(focusBtn, icon(focused ? 'x' : 'unfold'), focused ? t('exitFocus') : t('focusMode'));
    focusBtn.title = focused ? t('focusOnTitle') : t('focusOffTitle');
    fullBtn.hidden = !focused || !document.fullscreenEnabled;
  }

  /** Mission tabs: every mission is always visible and one click away. */
  function renderTabs() {
    const inFinal = final.classList.contains('show');
    const hold = demoing || busy; // no jumping away mid-run or mid-demo
    const allDone = unlocked.size === MISSIONS.length;
    fill(tabs, MISSIONS.map((mission, i) => {
      const x = localizeMission(mission, getLang());
      const state = unlocked.has(i) ? 'done' : solved.has(i) ? 'solved' : '';
      return h('button', {
        class: `kvx-tab ${state} ${i === mi && !inFinal ? 'on' : ''}`, type: 'button', disabled: hold,
        'aria-current': i === mi && !inFinal ? 'step' : null,
        title: t('tabTitle', i + 1, x.title, state),
        onclick: () => goMission(i),
      }, h('b', {}, unlocked.has(i) ? icon('check') : String(i + 1)), h('span', {}, t('tabShort')[i]));
    }), h('button', {
      class: `kvx-tab final ${inFinal ? 'on' : ''}`, type: 'button', disabled: hold || !allDone,
      title: allDone ? t('finalTitleOn') : t('finalTitleOff'),
      onclick: () => startFinal(),
    }, h('b', {}, '★'), h('span', {}, t('final'))));
  }

  function goMission(i) {
    if (demoing || busy) return;
    leaveFinal();
    loadMission(i);
  }

  // ---------------------------------------------------------------- the dock

  /** Slide the checkpoint panel up. It never blocks the game. */
  function showDock(kind, kicker, title, body, pill) {
    dockKind = kind;
    dock.classList.toggle('turn', kind === 'turn'); // the smaller "Your turn" panel
    dockKicker.textContent = kicker;
    dockTitle.textContent = title;
    fill(dockBody, body);
    setPill(pill);
    setDockOpen(true);
  }

  function setPill(text) {
    dockPillText = text;
    fill(dockPill, icon('chevron'), text);
  }

  /** Open the panel, or fold it to the pill (when there is something to come back to). */
  function setDockOpen(open) {
    dock.classList.toggle('open', open && Boolean(dockKind));
    root.classList.toggle('dock-min', !open && Boolean(dockKind));
    dockToggle.setAttribute('aria-expanded', String(open));
  }

  function hideDock() {
    dockKind = null;
    dock.classList.remove('open');
    root.classList.remove('dock-min');
    later(() => !dockKind && fill(dockBody), 500); // empty it once the slide-out has finished
  }

  function renderDefinition(fresh = -1) {
    const scope = new Set();
    fill(def, definition(getLang()).map((part) => (typeof part === 'string' ? termify(part, scope)
      : h('span', { class: `kvx-slot ${unlocked.has(part) ? 'open' : ''} ${fresh === part ? 'fresh' : ''}`, title: unlocked.has(part) ? '' : t('slotTitle', part + 1) }, localizeMission(MISSIONS[part], getLang()).part))));
  }

  function say(text, kind = '') {
    bubble.textContent = text;
    bubble.className = `kvx-bubble show ${kind}`;
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove('show'), 2600);
  }

  function clearLog() {
    fill(log);
    logScope = new Set();
  }

  /** The right-hand panel shows telemetry, or the list of words this game explains. */
  function showTele(mode) {
    teleMode = mode;
    const words = mode === 'words';
    log.hidden = words;
    teleLabel.hidden = words;
    wordsList.hidden = !words;
    wordsLabel.hidden = !words;
    const known = WORDS.filter(isSeen).length;
    fill(teleSwitch, ...(words ? [icon('chevronLeft'), t('telemetry')] : [icon('book'), t('words'), h('small', {}, `${known}/${WORDS.length}`)]));
    teleSwitch.title = words ? t('teleTitle') : t('wordsTitle');
    if (words) {
      fill(wordsList, WORDS.map((id) => h('li', { class: isSeen(id) ? 'seen' : '' },
        termButton(id), h('span', {}, wordText(BY_ID.get(id), getLang()).short), isSeen(id) && icon('check'))));
    }
  }

  /** A short note right under the program (shaking it), until the player changes the program. */
  function hintProgram(text) {
    const target = controls.querySelector('.kvx-program:not(.kvx-pool), .kvx-text');
    if (!target) return say(text, 'bad');
    controls.querySelector('.kvx-inline-hint')?.remove();
    target.after(h('p', { class: 'kvx-inline-hint', role: 'alert' }, icon('info'), h('span', {}, termify(text))));
    target.classList.remove('shake');
    void target.offsetWidth;
    target.classList.add('shake');
    target.scrollIntoView({ block: 'nearest' });
  }

  function addLog(text, kind = '') {
    log.append(h('div', { class: kind }, termify(text, logScope)));
    log.scrollTop = log.scrollHeight;
  }

  const canEdit = () => !busy && !exec && !won;

  function chip(cmd, where, index) {
    const c = CMD[cmd];
    return h('button', {
      class: 'kvx-chip', type: 'button', draggable: 'true', title: t('cmdTip')[cmd], 'data-cmd': cmd,
      ondragstart: (e) => {
        e.dataTransfer.setData('text/plain', JSON.stringify({ where, index, cmd }));
        e.dataTransfer.effectAllowed = where === 'palette' ? 'copy' : 'move';
      },
      onclick: () => clickChip(where, index, cmd),
    }, icon(c.ico), c.label, where === 'palette' && m().mode === 'build' && h('kbd', {}, KEY_FOR[cmd]));
  }

  /**
   * Add or remove a command. `from` is the element it was picked from (a command, a pad button);
   * leave it out to use the command's own button, or pass false for no animation (a drag-and-drop
   * already showed the move).
   */
  function clickChip(where, index, cmd, from) {
    if (!canEdit()) return;
    if (!demoing) dismissTurn();
    const order = m().mode === 'order';
    flights.finishAll(); // anything still in the air lands before the program changes
    let source = from;
    if (where === 'palette') {
      if (program.length >= 30) return;
      source ??= controls.querySelector(`.kvx-palette .kvx-chip[data-cmd="${cmd}"]`);
      program.push(cmd);
      sfx.add();
    } else if (where === 'pool') {
      source ??= controls.querySelectorAll('.kvx-pool .kvx-chip')[index];
      program.push(pool.splice(index, 1)[0]);
      sfx.add();
    } else {
      source ??= programChips()[index];
      const [removed] = program.splice(index, 1);
      if (order) pool.push(removed);
      sfx.remove();
    }
    const fromRect = source ? source.getBoundingClientRect() : null;
    const look = source && source.classList?.contains('kvx-chip') ? source : null; // source may be false (no animation)
    if (where !== 'program' && fromRect) arriving.add(program.length - 1);
    renderControls();
    if (!fromRect) return;
    if (where === 'program') {
      // Back where it came from: the mixed-up pile, or the command it was copied from.
      const home = order ? [...controls.querySelectorAll('.kvx-pool .kvx-chip')].at(-1) : controls.querySelector(`.kvx-palette .kvx-chip[data-cmd="${cmd}"]`);
      flights.fly(fromRect, home, { look, leave: true });
    } else {
      const slot = program.length - 1;
      flights.fly(fromRect, programChips()[slot], { look, onLand: () => land(slot) });
    }
  }

  const programChips = () => [...controls.querySelectorAll('.kvx-program:not(.kvx-pool) .kvx-chip')];

  /** The command's copy has arrived: show the real one in its slot, with a small settle. */
  function land(slot) {
    arriving.delete(slot);
    const li = controls.querySelectorAll('.kvx-program:not(.kvx-pool) > li')[slot];
    if (!li) return;
    li.classList.remove('kvx-arriving');
    li.classList.remove('kvx-landed');
    void li.offsetWidth;
    li.classList.add('kvx-landed');
  }

  /** Make a list accept dropped chips, inserting where the pointer is. */
  function dropZone(list, target) {
    // Lists are rebuilt on every render, so plain listeners are released with the old element.
    list.addEventListener('dragover', (e) => {
      if (!canEdit()) return;
      e.preventDefault();
      list.classList.add('over');
    });
    list.addEventListener('dragleave', () => list.classList.remove('over'));
    list.addEventListener('drop', (e) => {
      e.preventDefault();
      list.classList.remove('over');
      if (!canEdit()) return;
      let data;
      try {
        data = JSON.parse(e.dataTransfer.getData('text/plain'));
      } catch {
        return;
      }
      const chips = [...list.querySelectorAll('.kvx-chip')];
      let at = chips.findIndex((c) => {
        const r = c.getBoundingClientRect();
        return e.clientY < r.top + r.height / 2 || (e.clientY < r.bottom && e.clientX < r.left + r.width / 2);
      });
      if (at < 0) at = chips.length;
      const into = target === 'program' ? program : pool;
      if (data.where === 'palette') {
        if (target !== 'program' || program.length >= 30) return;
        program.splice(at, 0, data.cmd);
      } else {
        const from = data.where === 'program' ? program : pool;
        const [moved] = from.splice(data.index, 1);
        if (from === into && data.index < at) at--;
        into.splice(at, 0, moved);
      }
      sfx.add();
      renderControls();
    });
  }

  /**
   * Draw where the current program would drive, from the start (route() in missions.js).
   * Hidden while the rover runs, after a win, in mission 4, and when the player turns it off.
   */
  function updatePath() {
    if (!scene) return;
    const mission = m();
    let cmds = program;
    if (mission.mode === 'code') {
      const parsed = parseProgram(code, getLang());
      cmds = parsed.ok ? parsed.cmds.map((c) => c.cmd) : []; // a typo draws nothing rather than a wrong route
    }
    const show = showPath && !mission.delay && !busy && !exec && !won && cmds.length > 0; // exec: mid-run (step by step)
    const key = show ? `${mi}|${cmds.join(',')}` : '';
    if (key === pathKey) return;
    pathKey = key;
    const r = show ? route(mission, cmds) : null;
    scene.setPath(r);
    root.dataset.route = r ? (r.blocked ? 'blocked' : 'clear') : 'hidden'; // for the sweep and styling
  }

  function togglePath() {
    showPath = !showPath;
    try {
      localStorage.setItem('knowverse.path', showPath ? 'on' : 'off');
    } catch {
      /* storage blocked: it still works for this visit */
    }
    renderTools();
    updatePath();
  }

  function renderControls() {
    updatePath();
    const mission = m();
    const edit = canEdit();
    let body;
    if (mission.mode === 'code') {
      const highlight = exec ? exec.lineOf[Math.min(exec.i, exec.lineOf.length - 1)] : -1;
      body = [
        h('div', { class: 'kvx-hint cmd' }, termify(hasKeyboard() ? t('hintInsertType') : t('hintInsert'))),
        h('div', { class: 'kvx-palette' }, ['forward()', 'left()', 'right()', 'forward(3)'].map((s) =>
          h('button', { class: 'kvx-ins', type: 'button', disabled: !edit, title: s === 'forward(3)' ? wordText(BY_ID.get('argument'), getLang()).short : t('cmdTip')[s.slice(0, -2)], onclick: () => insert(s) }, s))),
        h('div', { class: 'kvx-hint prog' }, termify(t('hintLines'))),
        exec
          ? h('pre', { class: 'kvx-code' }, code.split('\n').map((line, i) => h('div', { class: `kvx-ln ${i === highlight ? 'on' : ''}` }, h('span', {}, String(i + 1)), line || ' ')))
          : h('textarea', { class: 'kvx-text', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': t('programAria'), placeholder: t('codePlaceholder'), readOnly: !edit, oninput: (e) => ((code = e.target.value), dismissTurn(), updatePath()) }),
      ];
    } else {
      const current = exec && busy ? exec.lineOf[exec.i] : -1;
      const progList = h('ol', { class: 'kvx-program' },
        program.length
          ? program.map((c, i) => h('li', { class: `${i === current ? 'running' : ''} ${arriving.has(i) ? 'kvx-arriving' : ''}` }, chip(c, 'program', i)))
          : h('li', { class: 'kvx-empty' },
            h('span', {}, mission.mode === 'order' ? t('emptyOrder') : t('emptyBuild')),
            // Said where the player is looking when they start: the keyboard works too.
            hasKeyboard() && h('span', { class: 'kvx-empty-keys' }, t('keysBefore'), ' ', h('kbd', {}, '↑'), h('kbd', {}, '←'), h('kbd', {}, '→'), ' ', t('keysAfter'))));
      dropZone(progList, 'program');
      if (mission.mode === 'order') {
        const poolList = h('ol', { class: 'kvx-program kvx-pool' },
          pool.length ? pool.map((c, i) => h('li', {}, chip(c, 'pool', i))) : h('li', { class: 'kvx-empty' }, t('allPlaced')));
        dropZone(poolList, 'pool');
        body = [h('div', { class: 'kvx-hint cmd' }, termify(t('hintMixed'))), poolList, h('div', { class: 'kvx-hint prog' }, termify(t('hintReorder'))), progList];
      } else {
        body = [
          h('div', { class: 'kvx-hint cmd' }, termify(t('hintTapDrag'))),
          h('div', { class: 'kvx-palette' }, Object.keys(CMD).map((c) => chip(c, 'palette'))),
          h('div', { class: 'kvx-hint prog' }, termify(t('hintCount', program.length))),
          progList,
          h('div', { class: 'kvx-mini' },
            h('button', { class: 'kvx-btn small', type: 'button', disabled: !edit || !program.length, onclick: () => undoCommand() }, t('undo')),
            h('button', { class: 'kvx-btn small', type: 'button', disabled: !edit || !program.length, onclick: () => ((program = []), sfx.remove(), renderControls()) }, t('clear'))),
        ];
      }
    }
    fill(controls, body);
    const ta = controls.querySelector('textarea');
    if (ta) ta.value = code;
    controls.classList.toggle('locked', !edit);

    // Run row
    const blocked = mission.mode === 'order' && pool.length > 0;
    runBtn.disabled = busy || won || blocked;
    stepBtn.hidden = Boolean(mission.delay);
    stepBtn.disabled = busy || won || blocked;
    resetBtn.disabled = busy;
    fill(runBtn, icon('play'), mission.delay ? t('transmit') : exec ? t('continue') : t('run'));

    // Pulse what to do next.
    const empty = mission.mode === 'code' ? !code.trim() : program.length === 0;
    if (!empty || exec) played = true;
    howBtn.classList.toggle('guide', mi === 0 && !played);
    controls.querySelector('.kvx-palette, .kvx-pool')?.classList.toggle('guide', edit && empty && mission.mode !== 'code' && (played || mi > 0));
    runBtn.classList.toggle('guide', edit && !empty && !blocked);

    // The on-screen pad and action buttons mirror the panel's controls.
    for (const [cmd, b] of Object.entries(padKeys)) b.disabled = !edit || (mission.mode === 'order' && !pool.includes(cmd));
    padUndo.hidden = mission.mode === 'code';
    padUndo.disabled = !edit || !program.length;
    runFab.disabled = runBtn.disabled;
    tip(runFab, t('runFab', mission.delay));
    runFab.classList.toggle('guide', runBtn.classList.contains('guide'));
    stepFab.hidden = stepBtn.hidden;
    stepFab.disabled = stepBtn.disabled;
    resetFab.disabled = resetBtn.disabled;
    resetBtn.classList.toggle('guide', won && !busy);
    renderTabs();

  }

  /** Add a command from the arrow pad or the keyboard, whatever kind of editor this mission uses. */
  function addCommand(cmd, from) {
    if (!canEdit()) return;
    const mode = m().mode;
    if (mode === 'code') return insert(`${cmd}()`, from);
    if (mode === 'order') {
      const i = pool.indexOf(cmd);
      if (i >= 0) clickChip('pool', i, cmd, from);
      return;
    }
    clickChip('palette', 0, cmd, from);
  }

  /** Take the last command off the program (back into the mixed-up pile in mission 2). */
  function undoCommand() {
    if (!canEdit() || !program.length || m().mode === 'code') return;
    clickChip('program', program.length - 1, program[program.length - 1]);
  }

  function insert(s, from) {
    if (!canEdit()) return;
    flights.finishAll();
    const source = from || [...controls.querySelectorAll('.kvx-ins')].find((b) => b.textContent === s);
    const fromRect = source?.getBoundingClientRect();
    const look = source && source.classList?.contains('kvx-ins') ? source : null;
    const ta = controls.querySelector('textarea');
    const a = ta.selectionStart;
    const b = ta.selectionEnd;
    let before = ta.value.slice(0, a);
    if (before && !before.endsWith('\n')) before += '\n';
    const after = ta.value.slice(b).replace(/^\n/, '');
    ta.value = `${before}${s}\n${after}`;
    const caret = before.length + s.length + 1;
    ta.setSelectionRange(caret, caret);
    ta.focus();
    code = ta.value;
    sfx.add();
    renderControls();
    const fresh = controls.querySelector('textarea');
    fresh?.focus();
    fresh?.setSelectionRange(caret, caret);
    if (fromRect) flights.fly(fromRect, fresh, { look, leave: true }); // the line glides into the editor
  }

  // ---------------------------------------------------------------- missions

  function syncDemoControls() {
    demoPauseBtn.textContent = director.paused ? t('demoResume') : t('demoPause');
    demoSpeedBtn.textContent = t('demoSpeeds')[director.mode];
  }

  function loadMission(i) {
    flights.finishAll();
    dismissTurn();
    mi = i;
    const mission = m();
    won = false;
    exec = null;
    busy = false;
    runs = 0;
    prediction = null;
    lastResult = null;
    program = [];
    pool = mission.pool ? [...mission.pool] : [];
    code = mission.starter || '';
    renderMissionText();
    hideDock();
    clearLog();
    addLog(t('linkUp'), 'acc');
    scene?.setMission(mission);
    renderDefinition();
    renderTools(); // the Path button is off in mission 4
    renderControls();
  }

  // ---------------------------------------------------------------- notes panel

  /** Show the current mission's note (in the game's language) in the panel, with its diagrams. */
  function renderNotes() {
    const key = `${mi}|${getLang()}`;
    if (notesFor === key) return;
    notesFor = key;
    unhydrateNotes?.();
    unhydrateNotes = null;
    const note = missionNote(mi);
    if (!note) {
      notesTitle.textContent = m().title;
      fill(notesBody, h('p', { class: 'kvx-notes-missing' }, t('notesMissing')));
      return;
    }
    const view = inLang(note);
    notesTitle.textContent = view.title;
    fill(notesBody,
      getLang() === 'te' && !note.te && h('p', { class: 'kvx-notes-missing' }, t('notesUntranslated')),
      h('div', { html: renderMarkdown(view.body).html }));
    unhydrateNotes = hydrate(notesBody);
    notesBody.scrollTop = 0;
  }

  function setNotesOpen(on) {
    notesOpen = on;
    if (on) {
      renderNotes();
      root.style.setProperty('--kvx-head-h', `${root.querySelector('.kvx-head')?.offsetHeight || 0}px`);
    } else setNotesFull(false);
    notesPanel.classList.toggle('open', on);
    root.classList.toggle('notes-open', on);
    notesPanel.inert = !on;
    notesBtn.classList.toggle('on', on);
    notesBtn.setAttribute('aria-pressed', String(on));
  }

  function setNotesFull(on) {
    notesFull = on && notesOpen;
    notesPanel.classList.toggle('full', notesFull);
    drawNotesExpand();
  }

  function drawNotesExpand() {
    fill(notesExpand, icon(notesFull ? 'fold' : 'unfold'));
    notesExpand.title = notesExpand.ariaLabel = notesFull ? t('notesCollapse') : t('notesExpand');
  }

  /** Mark the part of "The idea" that Explain is talking about (step i), and bring it into view. */
  function markNote(i) {
    for (const el of notesBody.querySelectorAll('.kvx-now')) el.classList.remove('kvx-now');
    const head = i == null ? null : notesBody.querySelectorAll('h3')[i];
    if (!head) return;
    for (let el = head; el && (el === head || !/^H[23]$/.test(el.tagName)); el = el.nextElementSibling) el.classList.add('kvx-now');
    const reduce = matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const top = head.getBoundingClientRect().top - notesBody.getBoundingClientRect().top + notesBody.scrollTop - 12;
    notesBody.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
  }

  function renderMissionText() {
    if (notesOpen) renderNotes(); // the panel follows the mission and the language
    const mission = m();
    missionKicker.textContent = t('kicker', mi + 1, MISSIONS.length);
    missionTitle.textContent = mission.title;
    fill(missionBrief, termify(mission.brief));
    missionNote.hidden = !mission.delay;
  }

  function setView(v) {
    view = v;
    scene?.setView(v);
    renderTools();
  }

  // ---------------------------------------------------------------- running

  /** Turn the current program into simulated steps. Returns false if there is nothing to run. */
  function prepare() {
    const mission = m();
    let cmds;
    let lineOf;
    let lines = 0;
    if (mission.mode === 'code') {
      addLog(t('sending'));
      const parsed = parseProgram(code, getLang());
      if (!parsed.ok) {
        const { error } = parsed;
        addLog(error.message, 'bad');
        addLog(error.hint, 'acc');
        say(error.plainEnglish ? t('noEnglish') : t('unknownCmd'), 'bad');
        sfx.error();
        const ta = controls.querySelector('textarea');
        ta?.classList.remove('shake');
        void ta?.offsetWidth;
        ta?.classList.add('shake');
        return false;
      }
      cmds = parsed.cmds.map((c) => c.cmd);
      lineOf = parsed.cmds.map((c) => c.line);
      lines = parsed.lines;
    } else {
      cmds = [...program];
      lineOf = cmds.map((_, i) => i);
    }
    if (!cmds.length) {
      addLog(t('noInstructions'), 'bad');
      // Say it where the player is looking: under their (empty) program, not on the 3D view.
      hintProgram(mission.mode === 'code' ? t('emptyCode') : t('emptyRun'));
      sfx.error();
      return false;
    }
    runs++;
    scene?.reset();
    exec = { sim: simulate(mission, cmds), i: 0, lineOf, cmds, lines };
    return true;
  }

  async function runAll() {
    if (busy || won) return;
    if (!demoing) dismissTurn();
    flights.finishAll(); // the program runs as the player sees it, every command in its slot
    if (!focused) enterFocus(); // a run is watched: open the game across the window first
    showTele('log');
    const mission = m();
    if (!exec) {
      if (!prepare()) return;
      if (mission.delay) {
        busy = true;
        renderControls();
        addLog(t('locked'), 'acc');
        await predict();
        if (disposed) return;
        if (!exec) return void ((busy = false), renderControls()); // the demo was skipped mid-prediction
        await countdown();
        if (disposed) return;
      }
    }
    busy = true;
    renderControls();
    while (exec && exec.i < exec.sim.steps.length && !disposed) await stepOnce();
    if (exec && !disposed) finish();
    busy = false;
    if (!disposed) renderControls();
  }

  async function runStep() {
    if (busy || won || m().delay) return;
    if (!focused) enterFocus();
    if (!exec && !prepare()) return;
    busy = true;
    renderControls();
    await stepOnce();
    if (exec && exec.i >= exec.sim.steps.length) finish();
    busy = false;
    if (!disposed) renderControls();
  }

  async function stepOnce() {
    const step = exec.sim.steps[exec.i];
    renderControls();
    addLog(`T+${String(exec.i + 1).padStart(2, '0')}  ${step.cmd}()`);
    if (step.event === 'turn') {
      sfx.turn();
      say(t('say')[step.cmd]);
    } else if (step.event === 'move') {
      sfx.move();
    }
    await scene?.play(step, SPEEDS[speed].ms);
    if (disposed || !exec) return;
    if (step.sample) {
      sfx.pick();
      say(t('say').sample, 'ok');
      addLog(t('sampleLog'), 'ok');
    }
    if (step.event === 'crash' || step.event === 'offmap') {
      sfx.crash();
      flash.classList.remove('on');
      void flash.offsetWidth;
      flash.classList.add('on');
      say(t('say')[step.event], 'bad');
      addLog(step.event === 'crash' ? t('crashLog') : t('offmapLog'), 'bad');
    }
    exec.i++;
  }

  function finish() {
    const mission = m();
    const { sim, cmds, lines } = exec;
    exec = null;
    lastResult = sim;
    if (prediction) {
      const hitIt = prediction.x === sim.end.x && prediction.y === sim.end.y;
      addLog(hitIt ? t('predRight') : t('predWrong'), hitIt ? 'ok' : 'acc');
    }
    if (sim.reached) {
      won = true;
      if (mission.delay) finalProgram = cmds;
      sfx.win();
      say(t('flagReached'), 'ok');
      addLog(t('success'), 'ok');
      scene?.celebrate();
      solved.add(mi);
      level?.onProgress?.('try');
      later(() => debrief(sim, { cmds, runs, lines }), 1100);
    } else if (!demoing) {
      if (!sim.crashed) {
        addLog(t('notAtFlag'), 'bad');
        say(t('notFlagSay'));
        sfx.error();
      }
      if (mission.delay) addLog(t('delayFix'), 'acc');
    }
    renderControls();
  }

  function resetRun() {
    if (busy) return;
    won = false; // after a win, Reset lets the player drive the mission again
    exec = null;
    prediction = null;
    scene?.reset();
    addLog(t('backAtStart'));
    renderControls();
  }

  /** Mission 4: ask where the rover will stop before the signal arrives. */
  function predict() {
    return new Promise((resolve) => {
      if (!scene) return resolve();
      const done = (tile) => {
        cancelPick = null;
        scene.setPicking(false);
        pickBar.classList.remove('show');
        if (tile) {
          prediction = tile;
          scene.setPrediction(tile);
          addLog(t('predLogged', tile.x + 1, tile.y + 1), 'acc');
        }
        resolve();
      };
      fill(pickBar,
        h('span', {}, icon('target'), h('span', {}, termify(t('pickPrompt')))),
        h('button', { class: 'kvx-btn small', type: 'button', onclick: () => done(null) }, t('skip')));
      pickBar.classList.add('show');
      cancelPick = () => done(null);
      scene.opts.onPick = (tile) => (sfx.add(), done(tile));
      scene.setPicking(true);
    });
  }

  /** Mission 4: the 20-minute signal delay, compressed into a few seconds. */
  function countdown() {
    return new Promise((resolve) => {
      const time = h('b', {}, '20:00');
      fill(signal,
        h('div', { class: 'kvx-signal-row' }, h('span', { class: 'kvx-planet earth' }, 'Earth'), h('div', { class: 'kvx-beam' }, h('i')), h('span', { class: 'kvx-planet mars' }, 'Mars')),
        h('div', {}, t('inTransit'), time));
      signal.classList.add('show');
      let elapsed = 0;
      let lastTick = 0;
      const total = 2600;
      const ticker = frameLoop.add((dt) => {
        elapsed += dt;
        const left = Math.max(0, 1200 - Math.round((elapsed / total) * 1200));
        time.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
        signal.style.setProperty('--p', Math.min(1, elapsed / total));
        if (elapsed - lastTick > 90) (lastTick = elapsed), sfx.tick();
        if (elapsed < total && !disposed) return ACTIVE;
        ticker.remove();
        time.textContent = '00:00';
        later(() => {
          signal.classList.remove('show');
          addLog(t('received'), 'acc');
          resolve();
        }, 450);
        return IDLE;
      });
    });
  }

  // ---------------------------------------------------------------- focus mode

  /** Move the game over the whole window. The page underneath is locked, so nothing scrolls. */
  function enterFocus() {
    startGame(false);
    if (focused) return;
    focused = true;
    placeholder = h('div', { class: 'kvx-placeholder', style: { height: `${root.offsetHeight}px` } },
      h('span', {}, icon('unfold'), t('placeholder')),
      h('button', { class: 'kvx-btn small', type: 'button', onclick: () => exitFocus() }, t('bringBack')));
    root.replaceWith(placeholder);
    document.body.append(root);
    root.classList.add('focus');
    document.documentElement.classList.add('kvx-locked');
    root.focus({ preventScroll: true });
    renderTools();
  }

  function exitFocus() {
    if (!focused) return;
    if (level) return void level.onExit?.(); // a level lives in focus mode; leaving it leaves the level
    if (document.fullscreenElement === root) document.exitFullscreen?.().catch(() => {});
    focused = false;
    root.classList.remove('focus');
    placeholder?.replaceWith(root);
    placeholder = null;
    document.documentElement.classList.remove('kvx-locked');
    renderTools();
    root.scrollIntoView({ block: 'nearest' });
  }

  function toggleFullscreen() {
    if (!focused) enterFocus();
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else root.requestFullscreen?.().catch(() => {});
  }

  // ---------------------------------------------------------------- how-to-play demo

  /** Back to an untouched mission: empty program, rover at the start, fresh telemetry. */
  function resetEditor(message) {
    flights.finishAll();
    const mission = m();
    won = false;
    exec = null;
    busy = false;
    prediction = null;
    runs = 0;
    program = [];
    pool = mission.pool ? [...mission.pool] : [];
    code = mission.starter || '';
    scene?.reset();
    clearLog();
    if (message) addLog(message, 'acc');
    renderControls();
  }

  // Each demo uses the real controls through a ghost cursor, with the explanation beside it.
  // Demo programs are short and never solve the mission: they show how to play, not the answer.
  const explain = (text, step = 0, total = 0, key = '') => {
    const badge = total ? t('demoStepLabel', step, total) : t('demo');
    demoStep.textContent = badge;
    director.say(text, { badge, key });
  };
  const pauseRead = (ms = 2400) => director.sleep(ms, { holdInStep: true });
  const find = (sel) => controls.querySelector(sel) || root.querySelector(sel);
  const programList = () => find('.kvx-program:not(.kvx-pool)');
  const insButton = (label) => [...controls.querySelectorAll('.kvx-ins')].find((b) => b.textContent === label);

  /** Where a map square is, in the root's coordinates (for pointing at it). */
  function tilePoint(t) {
    const p = scene.tileOnScreen(t.x, t.y);
    const c = viewport.getBoundingClientRect();
    const o = root.getBoundingClientRect();
    return { x: c.left - o.left + p.x, y: c.top - o.top + p.y };
  }

  /** Point at the program, press Run, and narrate while the rover drives. */
  function runBeatsForRun(during, after) {
    return [
      {
        run: async (step, total) => {
          await director.click(runFab, 1000);
          explain(during, step, total, t('run'));
          await runAll();
          await director.sleep(500);
        },
        setup: () => {
          const sim = simulate(m(), program.length ? program : parse(code).cmds);
          sim.steps.forEach((s, idx) => {
            addLog(`T+${String(idx + 1).padStart(2, '0')} ${s.cmd}()`);
            if (s.sample) addLog(t('sampleLog'), 'ok');
          });
        },
      },
      {
        run: async (step, total) => {
          explain(after, step, total, t('telemetry'));
          await director.moveTo(log, 1050);
          await pauseRead(3000);
        },
      },
    ];
  }

  function buildBeats() {
    return [
      {
        run: async (step, total) => {
          explain(t('d').buildCommands, step, total);
          await director.moveTo(find('.kvx-palette'), 1050);
          await pauseRead(2400);
        },
      },
      {
        run: async (step, total) => {
          explain(t('d').buildDrag, step, total, 'forward()');
          await director.drag(find('.kvx-palette .kvx-chip[data-cmd="forward"]'), programList(), 1200);
          clickChip('palette', 0, 'forward', false); // the drag already showed the move
          await pauseRead(1600);
        },
        setup: () => program.push('forward'),
      },
      {
        run: async (step, total) => {
          explain(t('d').buildPad, step, total, '↑ forward()');
          await director.click(padKeys.forward, 1100);
          addCommand('forward');
          await pauseRead(2200);
        },
        setup: () => program.push('forward'),
      },
      {
        run: async (step, total) => {
          explain(t('d').buildTurn, step, total, '← / →');
          await director.click(padKeys.right, 950);
          addCommand('right');
          await pauseRead(2400);
        },
        setup: () => program.push('right'),
      },
      {
        run: async (step, total) => {
          explain(t('d').buildProgram, step, total);
          await director.moveTo(programList(), 1000);
          await pauseRead(2500);
        },
      },
      ...runBeatsForRun(t('d').buildRun, t('d').buildAfter),
    ];
  }

  function orderBeats() {
    return [
      {
        run: async (step, total) => {
          explain(t('d').orderWrong, step, total);
          await director.moveTo(find('.kvx-pool'), 1050);
          await pauseRead(2400);
        },
      },
      {
        run: async (step, total) => {
          explain(t('d').orderTap, step, total);
          await director.click(find('.kvx-pool .kvx-chip'), 950);
          clickChip('pool', 0, pool[0]);
          await pauseRead(1500);
        },
        setup: () => program.push(pool.shift()),
      },
      {
        run: async (step, total) => {
          explain(t('d').orderMoves, step, total);
          await director.moveTo(find('.kvx-program:not(.kvx-pool) .kvx-chip'), 950);
          await pauseRead(2200);
        },
      },
      {
        run: async (step, total) => {
          explain(t('d').orderBack, step, total);
          await director.press();
          clickChip('program', 0, program[0]);
          await pauseRead(2000);
        },
        setup: () => pool.push(program.shift()),
      },
      {
        run: async (step, total) => {
          explain(t('d').orderPad, step, total, '↑ forward()');
          await director.click(padKeys.forward, 1100);
          addCommand('forward');
          await pauseRead(2200);
        },
        setup: () => {
          const i = pool.indexOf('forward');
          if (i >= 0) program.push(pool.splice(i, 1)[0]);
        },
      },
      {
        run: async (step, total) => {
          explain(t('d').orderRun, step, total, t('run'));
          await director.moveTo(runFab, 1000);
          await pauseRead(2600);
        },
      },
    ];
  }

  function codeBeats() {
    return [
      {
        run: async (step, total) => {
          code = '';
          renderControls();
          explain(t('d').codeWrite, step, total);
          await director.moveTo(find('textarea'), 1050);
          await pauseRead(2400);
        },
        setup: () => { code = ''; },
      },
      {
        run: async (step, total) => {
          explain(t('d').codeInsert, step, total, 'forward()');
          for (const label of ['forward()', 'left()', 'forward()']) {
            await director.click(insButton(label), 850);
            insert(label);
            await director.sleep(750);
          }
          await pauseRead(1400);
        },
        setup: () => { code = 'forward()\nleft()\nforward()'; },
      },
      {
        run: async (step, total) => {
          explain(t('d').codeThree, step, total, 'forward(3)');
          await director.moveTo(insButton('forward(3)'), 900);
          await pauseRead(2400);
        },
      },
      ...runBeatsForRun(t('d').codeRun, t('d').codeAfter),
    ];
  }

  function delayBeats() {
    const cmds = ['forward', 'forward'];
    const stop = simulate(m(), cmds).end;
    return [
      {
        run: async (step, total) => {
          explain(t('d').delaySame, step, total);
          await director.moveTo(find('.kvx-palette'), 1050);
          await pauseRead(2500);
        },
      },
      {
        run: async (step, total) => {
          explain(t('d').delayBuild, step, total, '↑');
          for (const cmd of cmds) {
            await director.click(padKeys[cmd], 950);
            addCommand(cmd);
            await director.sleep(700);
          }
          await pauseRead(1200);
        },
        setup: () => program.push(...cmds),
      },
      {
        run: async (step, total) => {
          explain(t('d').delayTransmit, step, total, t('transmit'));
          await director.click(runFab, 1000);
          const running = runAll();
          if (scene) {
            while (!pickBar.classList.contains('show')) await director.sleep(80);
            explain(t('d').delayPick, step, total);
            await director.moveTo(tilePoint(stop), 1200);
            await pauseRead(1600);
            await director.press();
            scene.opts.onPick?.(stop);
            explain(t('d').delaySignal, step, total);
          }
          await running;
        },
      },
      {
        run: async (step, total) => {
          explain(t('d').delayAfter, step, total);
          await pauseRead(3000);
        },
      },
    ];
  }

  // ---------------------------------------------------------------- Explain (teacher walk-through)

  // Recorded voice per language: English in assets/voice/rover/, Telugu in assets/voice/rover/te/.
  const VOICE_DIR = { en: '', te: 'te/' };
  const teachVoice = {}; // language → Promise of that folder's voice.json (fetched on first Explain)
  const teachAudio = new Map(); // language + clip id → <audio>, made one step ahead so the voice starts at once
  let speaking = null; // the clip playing now

  const voiceUrl = (lang, file) => new URL(`../../assets/voice/rover/${VOICE_DIR[lang]}${file}`, import.meta.url).href;
  function loadVoice(lang) {
    if (!(lang in VOICE_DIR)) return Promise.resolve(null);
    teachVoice[lang] ??= fetch(voiceUrl(lang, 'voice.json')).then((r) => (r.ok ? r.json() : null), () => null);
    // A missing or failed manifest is asked for again on the next Explain, not remembered as "none".
    return teachVoice[lang].then((v) => (v || delete teachVoice[lang], v));
  }
  /** The recording `id` in the current language, only if it says exactly `caption` (the text shown). */
  function clipFor(voice, lang, id, caption) {
    const clip = voice?.clips?.[id];
    if (!clip || !clip.seconds || clip.key !== textKey(caption)) return null;
    const k = `${lang}:${id}`;
    if (!teachAudio.has(k)) {
      const a = new Audio(voiceUrl(lang, clip.file));
      a.preload = 'auto';
      teachAudio.set(k, a);
    }
    return { audio: teachAudio.get(k), ms: clip.seconds * 1000 };
  }
  function hushTeach() {
    if (!speaking) return;
    speaking.pause();
    speaking.currentTime = 0;
    speaking = null;
  }

  /** What a step points at: a thing on the map, or a part of the screen (never something hidden). */
  function teachTarget(at) {
    const mission = m();
    const tile = (p) => p && scene && tilePoint({ x: p[0], y: p[1] });
    const el = {
      palette: () => find('.kvx-palette'),
      pool: () => find('.kvx-pool'),
      program: () => (mission.mode === 'code' ? find('textarea') || find('.kvx-code') : programList()),
      run: () => runFab,
      telemetry: () => log,
      definition: () => find('.kvx-def'),
    }[at]?.();
    if (el) return el.getClientRects().length && el.getBoundingClientRect().width ? el : tile(mission.start);
    return tile({ rover: mission.start, goal: mission.goal, sample: mission.sample, rock: mission.rocks[0] }[at]) || tile(mission.start);
  }

  /**
   * Explain: a short lesson in three acts, like a teacher.
   *   1. The idea (IDEA in rover/teach.js): taught on the teaching stage (rover/ideas.js) with an
   *      everyday picture and a "try it" moment, before anything on screen is mentioned.
   *   2. The screen (TEACH): the cursor moves to each thing, the spotlight shows it.
   *   3. Your turn: the last step hands over and the "Your turn" panel says what to do.
   * The rail on the right shows the acts and what is being said; a recorded voice reads it.
   * Everything runs on the demo's timeline (pause, slow, back, next, skip, hover to pause) and the
   * player's work is never touched.
   */
  async function runTeach() {
    if (demoing || busy) return;
    played = true;
    setDockOpen(false);
    enterFocus();
    await sceneReady;
    if (disposed || demoing) return;
    const lang = getLang();
    const voice = await loadVoice(lang);
    if (disposed || demoing) return;
    const mi0 = mi;
    exec = null; // a run being stepped through ends here: the lesson moves the rover
    demoing = true;
    root.classList.add('demoing', 'lesson');
    demoTag.textContent = t('teachTag');
    setNotesOpen(false); // the rail takes the right-hand column while Explain runs
    ideaStage.warm(mi0);
    director.start({
      hints: { paused: t('demoPausedHint'), step: t('demoStepHint'), hover: t('demoHoverHint') },
      onState: (s) => {
        syncDemoControls();
        if (speaking) s.paused ? speaking.pause() : speaking.play().catch(() => {}); // the voice pauses with the caption
      },
    });

    const idea = IDEA[mi0] || [];
    const steps = TEACH[mi0];
    const caption = (line) => (lang === 'te' ? line.te : line.en);
    // Start the voice for one line; returns how long to keep the line up and whether it is voiced.
    const speak = (id, text, nextId, nextText) => {
      const clip = clipFor(voice, lang, id, text);
      if (nextId) clipFor(voice, lang, nextId, nextText); // fetch the next sentence meanwhile
      if (clip) {
        speaking = clip.audio;
        speaking.currentTime = 0;
        speaking.play().catch(() => {});
      }
      // Without a recording, the line stays up for about the time it takes to read.
      return { ms: clip ? clip.ms + 400 : Math.max(2800, text.split(/\s+/).length * 340), voiced: Boolean(clip) };
    };
    const lessonTitles = idea.map((b) => (lang === 'te' ? b.title?.te : b.title?.en) || '');
    const show = (index, n, total) => {
      drawRail(index, idea.length, steps.length, lessonTitles);
      demoStep.textContent = t('demoStepLabel', n, total);
    };

    const ideaBeats = idea.map((beat, bi) => ({
      run: async (n, total) => {
        const text = caption(beat);
        root.classList.add('idea');
        // Keep the drawing below the control bar, however many rows it wraps to on this screen.
        ideaStage.el.style.setProperty('--idea-top', `${Math.round(demoBar.offsetTop + demoBar.offsetHeight + 14)}px`);
        ideaStage.show(true);
        director.pointer(false);
        show(bi, n, total);
        const next = idea[bi + 1];
        const { ms, voiced } = speak(ideaClipId(mi0, bi), text, next && ideaClipId(mi0, bi + 1), next && caption(next));
        try {
          await Promise.all([
            ideaStage.run(mi0, beat, { tween: director.tween, until: director.until, lang, rover: roverControls(), sound: sfx, ms, caption: text, subtitles: subtitlesOn || !voiced }),
            director.sleep(ms, { holdInStep: !beat.try }),
          ]);
        } finally {
          hushTeach();
        }
      },
    }));
    const screenBeats = steps.map((step, si) => ({
      run: async (n, total) => {
        const text = caption(step);
        root.classList.remove('idea');
        ideaStage.show(false);
        director.pointer(true);
        scene?.recenter(); // back to the whole game for the tour
        show(idea.length + si, n, total);
        director.say(text, { badge: t('demoStepLabel', n, total) });
        await director.moveTo(teachTarget(step.at), 950);
        if (step.turn) showTurn(); // "the steps are on the screen": the Your turn panel slides up as it is said
        const next = steps[si + 1];
        const { ms } = speak(clipId(mi0, si), text, next && clipId(mi0, si + 1), next && caption(next));
        try {
          await director.sleep(ms, { holdInStep: true });
        } finally {
          hushTeach();
        }
      },
    }));
    const beats = [...ideaBeats, ...screenBeats];
    try {
      await director.sleep(400);
      await director.play(beats, {
        onBeat: (i) => {
          demoBeat = i;
          demoPrevBtn.disabled = i === 0;
        },
      });
      endTeach(t('teachDone'));
    } catch (err) {
      if (err instanceof Interrupted) return endTeach();
      console.error(err);
      endTeach(t('demoFailed'));
    }
  }

  /**
   * The real rover, for Explain's idea scenes (rover/ideas.js): put it back at the start, mark a
   * square, find a square on screen, and act out instructions step by step on the demo's clock.
   * endTeach() puts the world back the way the player left it.
   */
  function roverControls() {
    if (!scene) return null;
    return {
      reset: () => (scene.reset(), scene.setPath(null)),
      start: () => m().start,
      /** Camera: 'close' on the rover's square, 'follow' it as it drives, 'wide' for the whole map. */
      shot: (kind) => {
        const [x, y] = m().start;
        if (kind === 'close') scene.focus(x, y);
        else if (kind === 'follow') scene.followRover();
        else scene.recenter();
      },
      tileAt: (cx, cy) => scene.tileAt(cx, cy),
      mark: (t) => scene.setPrediction(t ? { x: t[0], y: t[1] } : null),
      client: (t) => {
        const p = scene.tileOnScreen(t[0], t[1]);
        const c = viewport.getBoundingClientRect();
        return { x: c.left + p.x, y: c.top + p.y };
      },
      /** Act out `cmds` from the mission's start, playing the steps from `from` on. Returns simulate()'s result. */
      async run(cmds, tween, onStep, { from = 0, fast = false } = {}) {
        const sim = simulate(m(), cmds);
        for (let i = from; i < sim.steps.length; i++) {
          onStep?.(i);
          const step = sim.steps[i];
          const ms = fast ? 140 : 640;
          if (!fast) sfx[step.event === 'move' ? 'move' : step.event === 'turn' ? 'turn' : 'crash']();
          await Promise.all([scene.play(step, ms), tween(fast ? 160 : step.event === 'turn' ? 600 : 760)]);
        }
        return sim;
      },
    };
  }

  /**
   * The lesson rail: a chapter list, like a video's. Each beat of "the idea" is a chapter, then the
   * screen tour and your turn. No paragraph to read (the voice says it; subtitles are one tap away).
   * `index` counts idea beats first, then screen steps.
   */
  function drawRail(index, ideaCount, stepCount, titles) {
    rail.firstChild.textContent = t('teachTag');
    railTitle.textContent = m().title;
    const screenAt = index - ideaCount; // which screen step, once past the idea
    const turnNow = screenAt === stepCount - 1;
    const row = (label, state, n, sub) =>
      h('li', { class: state, 'aria-current': state === 'now' ? 'step' : null },
        h('b', {}, state === 'done' ? icon('check') : String(n)), h('span', {}, label, sub ? h('small', {}, sub) : null));
    const state = (i) => (i < index ? 'done' : i === index ? 'now' : '');
    fill(railActs,
      h('li', { class: 'kvx-rail-group' }, t('actIdea')),
      titles.map((title, i) => row(title, state(i), i + 1)),
      h('li', { class: 'kvx-rail-group' }, t('actScreen')),
      row(t('railTour'), screenAt < 0 ? '' : turnNow ? 'done' : 'now', ideaCount + 1, screenAt >= 0 && !turnNow ? t('railStepOf', screenAt + 1, stepCount - 1) : ''),
      row(t('actTurn'), turnNow ? 'now' : '', ideaCount + 2));
    railStep.textContent = '';
    railText.textContent = '';
    fill(rail.lastChild,
      h('button', { class: 'kvx-rail-cc', type: 'button', 'aria-pressed': String(subtitlesOn), onclick: () => toggleSubtitles() }, icon('message'), subtitlesOn ? t('ccOn') : t('ccOff')),
      h('span', {}, t('railHint')));
  }

  /** Subtitles (CC) in Explain's idea scenes: off by default (voice + pictures teach best), remembered. */
  function toggleSubtitles() {
    subtitlesOn = !subtitlesOn;
    try {
      localStorage.setItem(CC_KEY, subtitlesOn ? '1' : '0');
    } catch {
      /* private window: it lasts for this visit */
    }
    ideaStage.subtitles(subtitlesOn);
    const btn = rail.querySelector('.kvx-rail-cc');
    if (btn) {
      fill(btn, icon('message'), subtitlesOn ? t('ccOn') : t('ccOff'));
      btn.setAttribute('aria-pressed', String(subtitlesOn));
    }
  }

  function endTeach(message) {
    hushTeach();
    markNote(null);
    director.cancel();
    ideaStage.show(false);
    // The idea scenes drove the rover and the camera: put both back and redraw the player's route.
    scene?.reset();
    scene?.recenter();
    pathKey = '';
    updatePath();
    demoing = false;
    root.classList.remove('demoing', 'lesson', 'idea');
    demoTag.textContent = t('demo');
    if (message) addLog(message, 'acc');
    if (message === t('teachDone')) level?.onProgress?.('idea');
    renderControls(); // the player's program is exactly as they left it
    showTurn(); // finished or skipped, the player is told what to do next
  }

  /**
   * "Your turn": after Explain, three plain steps for this mission (MISSIONS[i].steps) and what to
   * do if stuck. It slides up in the dock, folds to a pill, and goes away once the player starts
   * (adds a command, types, runs) or changes mission. A checkpoint on show is never replaced.
   */
  function showTurn() {
    if (disposed || won || (dockKind && dockKind !== 'turn')) return;
    const mission = m();
    if (!mission.steps?.length) return;
    showDock('turn', t('turnKicker'), t('turnTitle', mi + 1), [
      h('ol', { class: 'kvx-turn-steps' }, mission.steps.map((s) => h('li', {}, termify(s)))),
      h('p', { class: 'kvx-turn-note' }, t('turnDemoNote')),
      h('div', { class: 'kvx-actions' },
        h('button', { class: 'kvx-run', type: 'button', onclick: () => setDockOpen(false) }, icon('play'), t('turnStart')),
        h('button', { class: 'kvx-btn', type: 'button', onclick: () => (hideDock(), runTeach()) }, icon('learn'), t('turnAgain')),
        h('button', { class: 'kvx-btn', type: 'button', onclick: () => (hideDock(), runDemo()) }, icon('eye'), t('turnDemo'))),
    ], t('turnPill'));
  }
  /** The player has started: the "Your turn" panel has done its job. */
  function dismissTurn() {
    if (dockKind === 'turn') hideDock();
  }

  /** Play the demo for this mission. */
  async function runDemo() {
    if (demoing || busy) return;
    played = true;
    setDockOpen(false);
    enterFocus();
    await sceneReady; // the demo points at the 3D world, so wait for it
    if (disposed || demoing) return;
    resetEditor();
    demoing = true;
    root.classList.add('demoing');
    showTele('log');
    director.start({
      hints: { paused: t('demoPausedHint'), step: t('demoStepHint'), hover: t('demoHoverHint') },
      onState: () => syncDemoControls(),
    });
    try {
      await director.sleep(600);
      const mission = m();
      const beats = mission.mode === 'order' ? orderBeats()
        : mission.mode === 'code' ? codeBeats()
        : mission.delay ? delayBeats()
        : buildBeats();
      beats.push({
        run: async (step, total) => {
          explain(mission.mode === 'code' ? t('d').yourTurnCode : t('d').yourTurn, step, total);
          await director.moveTo(mission.mode === 'code' ? runFab : padKeys.forward, 1000);
          await pauseRead(2400);
        },
      });
      await director.play(beats, {
        onBeat: (i) => {
          demoBeat = i;
          demoPrevBtn.disabled = i === 0;
        },
        // Next / Previous: back to an untouched mission; play() then applies the beats before it.
        onJump: () => {
          cancelPick?.();
          resetEditor();
        },
      });
      endDemo(t('demoDone'));
    } catch (err) {
      if (err instanceof Interrupted) return endDemo(t('demoDone'));
      console.error(err); // a broken beat: say so instead of stopping silently
      endDemo(t('demoFailed'));
    }
  }

  function stopDemo() {
    if (demoing) director.cancel();
  }

  function endDemo(message) {
    director.cancel();
    cancelPick?.();
    demoing = false;
    root.classList.remove('demoing');
    resetEditor(message);
  }

  // ---------------------------------------------------------------- debrief and checkpoint

  function debrief(sim, run) {
    lastDebrief = [sim, run];
    const mission = m();
    const items = report(mission, sim, run, getLang());
    const status = h('p', { class: 'kvx-why' });
    const next = h('div', { class: 'kvx-actions' });
    const already = unlocked.has(mi);
    const options = mission.check.options.map((text, i) => h('button', { class: 'kvx-answer', type: 'button', onclick: (e) => answer(i, e.currentTarget) }, h('i', {}, 'ABC'[i]), h('span', {}, text)));
    const optionBox = h('div', { class: 'kvx-options' }, options);
    const showNext = () => {
      const last = mi === MISSIONS.length - 1;
      fill(next,
        level
          ? h('button', { class: 'kvx-run guide', type: 'button', onclick: () => level.onFinish?.() }, t('finishLevel'), icon('arrowRight'))
          : h('button', { class: 'kvx-run guide', type: 'button', onclick: () => (last ? startFinal() : goMission(mi + 1)) }, last ? t('finalChallenge') : t('nextMission'), icon('arrowRight')),
        h('button', { class: 'kvx-btn', type: 'button', title: t('resetFab'), onclick: () => resetRun() }, icon('reset'), t('playAgain')));
    };
    showDock('check', already ? t('completeUnlocked', mi + 1) : t('complete', mi + 1), already ? mission.title : mission.check.q, [
      h('ul', { class: 'kvx-chips' }, items.map((it) => h('li', { class: it.ok ? 'ok' : '' }, icon(it.ok ? 'check' : 'info'), h('span', {}, termify(it.text))))),
      already
        ? h('p', { class: 'kvx-why ok' }, h('b', {}, t('checkpointDone')), termify(mission.check.why))
        : [h('div', { class: 'kvx-hint cmd' }, t('checkpointHint')), optionBox],
      status, next], already ? t('pillNext') : t('pillWaiting'));
    if (already) showNext();

    function answer(i, btn) {
      if (i === mission.check.answer) {
        btn.classList.add('right');
        options.forEach((b) => (b.disabled = true));
        fill(status, h('b', {}, t('correct')), termify(mission.check.why));
        status.className = 'kvx-why ok';
        unlocked.add(mi);
        level?.onProgress?.('quiz');
        renderDefinition(mi);
        renderTabs();
        sfx.unlock();
        dockKicker.textContent = t('completeUnlocked', mi + 1);
        setPill(t('pillNext'));
        showNext();
      } else {
        btn.classList.add('wrong');
        btn.disabled = true;
        sfx.error();
        fill(status, h('b', {}, t('notQuite')), termify(mission.check.wrong[i]), t('tryAgain'));
        status.className = 'kvx-why bad';
      }
    }
  }

  // ---------------------------------------------------------------- final challenge

  function startFinal() {
    if (demoing || busy) return;
    hideDock();
    main.hidden = true;
    root.querySelector('.kvx-def').hidden = true;
    final.classList.add('show');
    const parts = MISSIONS.map((x) => localizeMission(x, getLang()).part);
    const blanks = parts.map(() => h('span', { class: 'kvx-blank' }));
    let at = 0;
    blanks[0].classList.add('next');
    const msg = h('p', { class: 'kvx-why' });
    const after = h('div', { class: 'kvx-after' });
    const bank = h('div', { class: 'kvx-bank guide' }, [...parts].sort(() => Math.random() - 0.5).map((p) => {
      const b = h('button', { class: 'kvx-btn', type: 'button', onclick: () => {
        if (p !== parts[at]) {
          b.classList.remove('shake');
          void b.offsetWidth;
          b.classList.add('shake');
          sfx.error();
          fill(msg, t('notYet'));
          msg.className = 'kvx-why bad';
          return;
        }
        blanks[at].textContent = p;
        blanks[at].className = 'kvx-blank filled';
        b.disabled = true;
        sfx.unlock();
        at++;
        fill(msg);
        if (at < parts.length) return blanks[at].classList.add('next');
        bank.classList.remove('guide');
        sfx.win();
        fill(msg, h('b', {}, t('perfect')));
        msg.className = 'kvx-why ok';
        fill(after,
          h('h3', { class: 'kvx-title' }, t('didIt')),
          h('p', { class: 'kvx-brief' }, termify(t('pythonIntro'))),
          h('pre', { class: 'kvx-py' }, toPython(finalProgram, 'Mission 4: reach the flag on Mars')),
          h('p', { class: 'kvx-brief' }, h('b', {}, t('thinkLabel')), t('thinkText')),
          h('button', { class: 'kvx-btn', type: 'button', onclick: restart }, icon('undo'), t('replay')));
      } }, p);
      return b;
    }));
    fill(final,
      h('div', { class: 'kvx-kicker' }, t('finalChallenge')),
      h('h3', { class: 'kvx-title' }, t('finalTitle')),
      h('p', { class: 'kvx-brief' }, t('finalBrief')),
      h('p', { class: 'kvx-sentence' }, definition(getLang()).map((part) => (typeof part === 'string' ? part : blanks[part]))),
      bank, msg, after);
    renderTabs();
  }

  function leaveFinal() {
    if (!final.classList.contains('show')) return;
    final.classList.remove('show');
    main.hidden = false;
    root.querySelector('.kvx-def').hidden = false;
  }

  function restart() {
    unlocked.clear();
    solved.clear();
    finalProgram = [];
    leaveFinal();
    loadMission(level ? level.mission : 0);
  }

  // ---------------------------------------------------------------- keyboard

  root.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('button, textarea, input, select, a')) root.focus({ preventScroll: true });
  }, { signal: listeners.signal });

  // Keys work while the game has the screen (focus mode) or keyboard focus.
  document.addEventListener('keydown', (e) => {
    if (!focused && !root.contains(document.activeElement)) return;
    if (!started) return; // the cover is up: its buttons work as normal buttons
    const tag = e.target.tagName;
    const typing = tag === 'TEXTAREA' || tag === 'INPUT';
    if (e.key === 'Escape') {
      if (demoing) stopDemo();
      else if (notesFull) setNotesFull(false);
      else if (notesOpen) setNotesOpen(false);
      else if (dock.classList.contains('open')) setDockOpen(false);
      else if (document.fullscreenElement) return; // the browser leaves full screen first
      else if (focused && !typing) exitFocus();
      return;
    }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (demoing) {
      if (e.key === ' ') { e.preventDefault(); director.togglePause(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); if (demoBeat > 0) director.prev(); }
      else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); director.next(); }
      else e.preventDefault();
      return;
    }
    if (final.classList.contains('show')) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const mission = m();
    const cmd = { ArrowUp: 'forward', ArrowLeft: 'left', ArrowRight: 'right' }[key];
    if (cmd) {
      e.preventDefault();
      addCommand(cmd);
      return;
    }
    const actions = {
      Backspace: () => undoCommand(),
      r: () => resetRun(),
      v: () => setView(view === 'mission' ? 'plan' : 'mission'),
      '+': () => scene?.zoomBy(0.8),
      '=': () => scene?.zoomBy(0.8),
      '-': () => scene?.zoomBy(1.25),
      0: () => scene?.recenter(),
      '?': () => runDemo(),
      h: () => runDemo(),
      e: () => runTeach(),
      n: () => setNotesOpen(!notesOpen),
      m: () => (sfx.toggle(), renderTools()),
      p: () => !m().delay && togglePath(),
      f: () => toggleFullscreen(),
    };
    if (tag !== 'BUTTON') {
      actions.Enter = () => runAll();
      actions[' '] = () => runStep();
    }
    if (actions[key]) {
      e.preventDefault();
      actions[key]();
    }
  }, { signal: listeners.signal });

  // ---------------------------------------------------------------- start

  renderStatic();
  renderTools();
  showTele('log');
  loadMission(level ? level.mission : 0);
  if (level) {
    root.classList.add('level');
    startGame(true);
    sceneReady.then(() => !disposed && runTeach());
  }

  /** The language changed (top bar switch): redraw every word in place. Progress is kept. */
  function relocalize() {
    if (demoing) stopDemo();
    renderStatic();
    renderTools();
    renderMissionText();
    renderDefinition();
    renderControls();
    showTele(teleMode);
    if (dockKind === 'turn') {
      const open = dock.classList.contains('open');
      showTurn();
      setDockOpen(open);
    } else if (dockKind && lastDebrief) {
      const open = dock.classList.contains('open');
      debrief(...lastDebrief);
      setDockOpen(open);
    }
    if (final.classList.contains('show')) startFinal();
  }
  document.addEventListener('kv-lang-changed', relocalize, { signal: listeners.signal });

  /** Leave the cover: load the 3D world and open the game across the window. */
  function startGame(focus = true) {
    if (!started) {
      started = true;
      root.classList.remove('covered');
      sceneReady = loadScene();
    }
    if (focus) enterFocus();
  }

  // The 3D world (and the three.js bundle) loads only when the player asks for the game.
  async function loadScene() {
    try {
      const { MarsScene } = await import('./rover/scene.js');
      if (disposed) return;
      scene = new MarsScene(viewport, { captureWheel: () => focused });
      scene.setMission(m());
      scene.setView(view);
      pathKey = '';
      updatePath();
      // Keep the loading picture up until the world is built, uploaded and compiled, so the first
      // thing the player sees is already smooth. Then build the other missions' landscapes.
      await scene.whenReady();
      if (disposed) return;
      poster.classList.add('gone');
      scene.prefetch(MISSIONS.map((x) => x.n));
    } catch (err) {
      console.error(err);
      posterText.textContent = t('noScene');
      poster.dataset.failed = '';
    }
  }

  // Leaving full screen with the browser's own controls keeps focus mode; refresh the buttons.
  document.addEventListener('fullscreenchange', () => renderTools(), { signal: listeners.signal });
  document.addEventListener('kv-words-changed', () => showTele(teleMode), { signal: listeners.signal });

  return () => {
    disposed = true;
    unhydrateNotes?.();
    flights.finishAll();
    director.cancel();
    ideaStage.destroy();
    if (focused) {
      if (document.fullscreenElement === root) document.exitFullscreen?.().catch(() => {});
      root.remove();
      document.documentElement.classList.remove('kvx-locked');
    }
    listeners.abort();
    clearTimeout(bubbleTimer);
    timers.forEach(clearTimeout);
    scene?.dispose();
    scene = null;
  };
}
