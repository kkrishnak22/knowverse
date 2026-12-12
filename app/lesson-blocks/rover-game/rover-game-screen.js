// The rover game's screen: every button, panel and label, built once, in four parts.
// Part of the rover game (rover-game.js): every part shares one `game` object, holding the game's
// values (game.mi, game.busy …), its screen pieces and its functions.

import { make, makeIcon } from '../../shared/page-pieces.js';
import { chosenLanguage, chooseLanguage } from '../../shared/language.js';
import { createFlights } from '../../shared/motion/flying-copies.js';
import { createDirector } from './how-to-play-demo.js';
import { createIdeaStage } from './idea-explainer.js';
import { t, CC_KEY } from './rover-game-basics.js';

/** Adds the tool buttons, the notes panel and the demo bar to the game. */
export function buildTheToolsAndNotes(game) {
  const { sfx } = game;
  const tabs = make('nav', { class: 'kvx-tabs' });
  const viewBtn = make('button', { class: 'kvx-tool', type: 'button', onclick: () => game.setView(game.view === 'mission' ? 'plan' : 'mission') });
  const soundBtn = make('button', { class: 'kvx-tool', type: 'button', onclick: () => (sfx.toggle(), game.renderTools()) });
  const pathBtn = make('button', { class: 'kvx-tool', type: 'button', onclick: () => game.togglePath() });
  game.showPath = true; // draw where the program will drive (remembered)
  try {
    game.showPath = localStorage.getItem('knowverse.path') !== 'off';
  } catch {
    /* storage blocked: keep the default */
  }
  game.subtitlesOn = (() => {
    try {
      return localStorage.getItem(CC_KEY) === '1';
    } catch {
      return false;
    }
  })(); // Explain's subtitles (CC), see toggleSubtitles()
  game.pathKey = ''; // what the drawn route was made from, so it is only rebuilt when that changes
  const helpBtn = make('button', { class: 'kvx-tool', type: 'button', onclick: () => game.runDemo() });
  const teachBtn = make('button', { class: 'kvx-tool', type: 'button', onclick: () => game.runTeach() });
  const notesBtn = make('button', { class: 'kvx-tool', type: 'button', onclick: () => game.setNotesOpen(!game.notesOpen) });
  // The notes panel: slides in from the right, expands to fill the game for reading.
  const notesTitle = make('h3', { class: 'kvx-notes-title' });
  const notesKicker = make('span', { class: 'kvx-notes-kicker' });
  const notesExpand = make('button', { class: 'kvx-notes-btn', type: 'button', onclick: () => game.setNotesFull(!game.notesFull) });
  const notesClose = make('button', { class: 'kvx-notes-btn', type: 'button', onclick: () => game.setNotesOpen(false) });
  const notesBody = make('div', { class: 'kvx-notes-body prose' });
  const notesPanel = make('aside', { class: 'kvx-notes', 'data-overlay': '', inert: true },
    make('header', { class: 'kvx-notes-head' }, make('div', { class: 'kvx-notes-names' }, notesKicker, notesTitle), notesExpand, notesClose),
    notesBody);
  game.notesOpen = false;
  game.notesFull = false;
  game.notesFor = ''; // which mission and language the panel shows
  game.unhydrateNotes = null;
  const focusBtn = make('button', { class: 'kvx-tool', type: 'button', onclick: () => (game.focused ? game.exitFocus() : game.enterFocus()) });
  const fullBtn = make('button', { class: 'kvx-tool', type: 'button', onclick: () => game.toggleFullscreen() });
  // In focus mode the game covers the top bar, so it carries its own language switch.
  const langBtn = make('button', { class: 'kvx-tool', type: 'button', onclick: () => chooseLanguage(chosenLanguage() === 'te' ? 'en' : 'te') });
  game.demoBeat = 0;
  const demoStep = make('span', { class: 'kvx-demo-step' });
  const demoText = make('span', { class: 'kvx-demo-text' });
  const demoPrevBtn = make('button', { class: 'kvx-btn small', type: 'button', onclick: () => game.demoBeat > 0 && game.director.prev() });
  const demoPauseBtn = make('button', { class: 'kvx-btn small', type: 'button', onclick: () => game.director.togglePause() });
  const demoNextBtn = make('button', { class: 'kvx-btn small', type: 'button', onclick: () => game.director.next() });
  const DEMO_MODES = ['normal', 'slow', 'step'];
  const demoSpeedBtn = make('button', {
    class: 'kvx-btn small',
    type: 'button',
    onclick: () => {
      const next = DEMO_MODES[(DEMO_MODES.indexOf(game.director.mode) + 1) % DEMO_MODES.length];
      game.director.setMode(next);
    },
  });
  const demoSkip = make('button', { class: 'kvx-btn small', type: 'button', onclick: () => game.stopDemo() });
  const demoTag = make('b', {}, 'DEMO'); // DEMO, or EXPLAIN for the teacher walk-through

  Object.assign(game, { tabs, viewBtn, soundBtn, pathBtn, helpBtn, teachBtn, notesBtn, notesTitle, notesKicker, notesExpand, notesClose, notesBody, notesPanel, focusBtn, fullBtn, langBtn, demoStep, demoText, demoPrevBtn, demoPauseBtn, demoNextBtn, DEMO_MODES, demoSpeedBtn, demoSkip, demoTag });
}

/** Adds the 3D stage with its arrow pad, action buttons and zoom buttons to the game. */
export function buildTheStage(game) {
  const { demoNextBtn, demoPauseBtn, demoPrevBtn, demoSkip, demoSpeedBtn, demoStep, demoTag, demoText } = game;
  const demoBar = make('div', { class: 'kvx-demo' }, demoTag, demoStep, demoText, demoPrevBtn, demoPauseBtn, demoNextBtn, demoSpeedBtn, demoSkip);
  // On-screen game controls, like a mobile game: an arrow pad that adds commands, and action buttons.
  const padBtn = (cls, ico, fn) => make('button', { class: cls, type: 'button', onclick: fn }, makeIcon(ico));
  const padKeys = {
    forward: padBtn('up', 'arrowUp', (e) => game.addCommand('forward', e.currentTarget)),
    left: padBtn('left', 'turnLeft', (e) => game.addCommand('left', e.currentTarget)),
    right: padBtn('right', 'turnRight', (e) => game.addCommand('right', e.currentTarget)),
  };
  const padUndo = padBtn('down', 'undo', () => game.undoCommand());
  const pad = make('div', { class: 'kvx-pad', role: 'group' }, make('i', { class: 'kvx-pad-hub' }), padKeys.forward, padKeys.left, padKeys.right, padUndo);
  const runFab = padBtn('kvx-fab run', 'play', () => game.runAll());
  const stepFab = padBtn('kvx-fab', 'skip', () => game.runStep());
  const resetFab = padBtn('kvx-fab', 'reset', () => game.resetRun());
  const actionPad = make('div', { class: 'kvx-act' }, resetFab, stepFab, runFab);
  const zoomInBtn = padBtn('', 'plus', () => game.scene?.zoomBy(0.8));
  const zoomOutBtn = padBtn('', 'minus', () => game.scene?.zoomBy(1.25));
  const recenterBtn = padBtn('', 'target', () => game.scene?.recenter());
  const hud = make('div', { class: 'kvx-hud' }, zoomInBtn, zoomOutBtn, recenterBtn);
  const def = make('p', { class: 'kvx-def-line' });
  const defNote = make('small', {});
  const viewport = make('div', { class: 'kvx-viewport' });
  const posterText = make('span', {});
  const poster = make('div', { class: 'kvx-poster' }, make('div', { class: 'kvx-poster-glow' }), posterText);
  const bubble = make('div', { class: 'kvx-bubble', role: 'status' });
  const signal = make('div', { class: 'kvx-signal' });
  const flash = make('div', { class: 'kvx-flash' });
  const pickBar = make('div', { class: 'kvx-pick' });
  const legend = { flag: make('span', {}), sample: make('span', {}), rock: make('span', {}) };
  const stage = make('div', { class: 'kvx-stage' }, viewport, poster, flash, bubble, signal, pickBar, hud, pad, actionPad, demoBar,
    make('div', { class: 'kvx-legend' },
      make('span', {}, make('i', { class: 'kvx-key flag' }), legend.flag),
      make('span', {}, make('i', { class: 'kvx-key sample' }), legend.sample),
      make('span', {}, make('i', { class: 'kvx-key rock' }), legend.rock)));

  Object.assign(game, { demoBar, padBtn, padKeys, padUndo, pad, runFab, stepFab, resetFab, actionPad, zoomInBtn, zoomOutBtn, recenterBtn, hud, def, defNote, viewport, posterText, poster, bubble, signal, flash, pickBar, legend, stage });
}

/** Adds the mission panel on the left, telemetry and the Explain rail on the right to the game. */
export function buildTheSidePanels(game) {
  const { stage } = game;
  const missionKicker = make('div', { class: 'kvx-kicker' });
  const missionTitle = make('h3', { class: 'kvx-title' });
  const missionBrief = make('p', { class: 'kvx-brief' });
  const missionNoteText = make('span', {});
  const missionNote = make('p', { class: 'kvx-note' }, makeIcon('clock'), missionNoteText);
  const howBtn = make('button', { class: 'kvx-btn small kvx-how', type: 'button', onclick: () => game.runDemo() });
  const controls = make('div', { class: 'kvx-controls' });
  const runBtn = make('button', { class: 'kvx-run', type: 'button', onclick: () => game.runAll() });
  const stepBtn = make('button', { class: 'kvx-btn', type: 'button', onclick: () => game.runStep() });
  const resetBtn = make('button', { class: 'kvx-btn', type: 'button', onclick: () => game.resetRun() });
  const speedText = make('span', {});
  const speedLabel = make('span', { class: 'kvx-speed-label' });
  const speedInput = make('input', { type: 'range', min: '0', max: '2', step: '1', value: String(game.speed), oninput: (e) => ((game.speed = Number(e.target.value)), (speedLabel.textContent = t('speeds')[game.speed])) });
  const keysStrip = make('div', { class: 'kvx-keys' });
  const log = make('div', { class: 'kvx-log', role: 'log', 'aria-live': 'polite' });
  const side = make('div', { class: 'kvx-side' },
    missionKicker, missionTitle, missionBrief, missionNote, howBtn, controls,
    make('div', { class: 'kvx-runrow' }, runBtn, stepBtn, resetBtn),
    make('label', { class: 'kvx-speed' }, speedText, speedInput, speedLabel),
    keysStrip);
  game.teleMode = 'log';
  game.logScope = new Set(); // underline each word once per log
  const teleLabel = make('div', { class: 'kvx-hint tele' });
  const wordsLabel = make('div', { class: 'kvx-hint words' });
  const teleSwitch = make('button', { class: 'kvx-switch', type: 'button', onclick: () => game.showTele(game.teleMode === 'log' ? 'words' : 'log') });
  const wordsList = make('ul', { class: 'kvx-words' });
  const tele = make('aside', { class: 'kvx-tele' }, make('div', { class: 'kvx-tele-head' }, teleLabel, wordsLabel, teleSwitch), log, wordsList);
  // While a demo plays, this catches clicks so the player cannot fight the ghost cursor.
  const shield = make('div', { class: 'kvx-shield' });
  // Mission and controls on the left, the 3D view in the centre, telemetry on the right.
  // Explain's lesson rail: while Explain runs it takes telemetry's place and shows the three acts
  // (the idea, the screen, your turn) and what the teacher is saying.
  const railTitle = make('h3', { class: 'kvx-rail-title' });
  const railActs = make('ol', { class: 'kvx-rail-acts' });
  const railStep = make('span', { class: 'kvx-rail-step' });
  const railText = make('p', { class: 'kvx-rail-text', 'aria-live': 'polite' });
  const rail = make('aside', { class: 'kvx-rail', 'aria-label': 'Explain' },
    make('span', { class: 'kvx-rail-kicker' }), railTitle, railActs,
    make('div', { class: 'kvx-rail-now' }, railStep, railText),
    make('p', { class: 'kvx-rail-hint' }));
  const main = make('div', { class: 'kvx-main' }, side, stage, tele, rail, shield);

  Object.assign(game, { missionKicker, missionTitle, missionBrief, missionNoteText, missionNote, howBtn, controls, runBtn, stepBtn, resetBtn, speedText, speedLabel, speedInput, keysStrip, log, side, teleLabel, wordsLabel, teleSwitch, wordsList, tele, shield, railTitle, railActs, railStep, railText, rail, main });
}

/** Adds the checkpoint dock, the cover, and the frame that holds it all to the game. */
export function buildTheDockCoverAndFrame(game) {
  const { def, defNote, el, focusBtn, fullBtn, helpBtn, langBtn, main, notesBtn, notesPanel, pathBtn, soundBtn, tabs, teachBtn, viewBtn } = game;
  // The teaching stage: Explain's first act draws the idea here, over the 3D view.
  const ideaStage = createIdeaStage(main);
  // The checkpoint panel: glass, slides up over the game, folds to a pill. Never blocks play.
  const dockKicker = make('span', { class: 'kvx-dock-kicker' });
  const dockTitle = make('h3', { class: 'kvx-dock-title' });
  const dockToggle = make('button', { class: 'kvx-dock-toggle', type: 'button', onclick: () => game.setDockOpen(false) });
  const dockBody = make('div', { class: 'kvx-dock-body' });
  const dock = make('section', { class: 'kvx-dock' },
    make('header', { class: 'kvx-dock-head' }, make('div', {}, dockKicker, dockTitle), dockToggle),
    dockBody);
  const dockPill = make('button', { class: 'kvx-dock-pill', type: 'button', onclick: () => game.setDockOpen(true) });
  const final = make('div', { class: 'kvx-final' });
  const brand = make('div', { class: 'kvx-brand' });
  // The cover: what the page shows before the player asks for the game.
  const coverKicker = make('span', { class: 'kvx-cover-kicker' });
  const coverTitle = make('h3', { class: 'kvx-cover-title' });
  const coverText = make('p', { class: 'kvx-cover-text' });
  const coverPlay = make('button', { class: 'kvx-run kvx-cover-play', type: 'button', onclick: () => game.startGame() });
  const coverHow = make('button', { class: 'kvx-btn', type: 'button', onclick: () => game.runDemo() });
  const coverNote = make('p', { class: 'kvx-cover-note' });
  const cover = make('div', { class: 'kvx-cover' },
    make('div', { class: 'kvx-cover-art', 'aria-hidden': 'true' }, make('i', { class: 'sun' }), make('i', { class: 'ridge far' }), make('i', { class: 'ridge near' }), make('i', { class: 'flag' })),
    make('div', { class: 'kvx-cover-body' }, coverKicker, coverTitle, coverText, make('div', { class: 'kvx-actions' }, coverPlay, coverHow), coverNote));
  // Pointing at Play (or tabbing to it) fetches the 3D code in advance, so the click feels instant.
  const warm = () => import('./mars-scene-3d.js').catch(() => {});
  coverPlay.addEventListener('pointerenter', warm, { once: true });
  coverPlay.addEventListener('focus', warm, { once: true });

  const root = make('div', { class: 'kvx covered', tabindex: '-1' },
    make('header', { class: 'kvx-head' },
      brand,
      tabs,
      make('div', { class: 'kvx-head-right' }, teachBtn, notesBtn, helpBtn, viewBtn, pathBtn, soundBtn, langBtn, fullBtn, focusBtn)),
    make('div', { class: 'kvx-def' }, defNote, def),
    main, dock, dockPill, final, notesPanel, cover);
  el.append(root);
  const director = createDirector(root);
  const flights = createFlights(root, { look: 'kvx-fly' }); // commands gliding into the program
  game.lastDebrief = null; // [sim, run] of the checkpoint on show, to redraw it in another language

  Object.assign(game, { ideaStage, dockKicker, dockTitle, dockToggle, dockBody, dock, dockPill, final, brand, coverKicker, coverTitle, coverText, coverPlay, coverHow, coverNote, cover, warm, root, director, flights });
}
