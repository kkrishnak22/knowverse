// Scenario for the Programming Universe page and its rover game.
// Each step says what must be true; the runner audits the page after (or during) every step.

import { q, sleep, waitFor, onScreen, press, click } from '../play-every-scenario.js';

export const page = 'programming/universe';

export async function run(step) {
  const M = { ...(await import('../../lesson-blocks/rover-game/game-rules.js')), ...(await import('../../lesson-blocks/rover-game/missions.js')) };
  const game = () => q('.kvx');
  const focusGame = () => game()?.focus({ preventScroll: true });
  const running = () => q('.kvx-fab.run')?.disabled && !q('.kvx-dock.open');

  await waitFor(() => q('.kvx-cover-play'), 15000); // the page has rendered
  await step('page: cover before anything loads', () => ({
    'cover is shown': Boolean(q('.kvx.covered .kvx-cover')),
    'no 3D engine downloaded': !performance.getEntriesByType('resource').some((r) => /three\.js|mars-scene-3d\.js/.test(r.name)),
  }));

  click(q('.kvx-cover-play'));
  // Opened, drawn and faded in (a cold first load compiles the 3D view, which takes a moment).
  await waitFor(() => game()?.classList.contains('focus') && q('.kvx canvas') && getComputedStyle(game()).opacity === '1', 15000);
  await sleep(600);
  // Fastest speed keeps the sweep short; every message still appears.
  const speed = q('.kvx-speed input');
  if (speed) (speed.value = '2'), speed.dispatchEvent(new Event('input', { bubbles: true }));
  await step('game: opened full screen', () => ({
    'focus mode is on': game().classList.contains('focus'),
    '3D view is drawn': Boolean(q('.kvx canvas')),
    'Run is on screen': onScreen(q('.kvx-fab.run')),
    // Players with a keyboard are told it works, where they look first: the empty program.
    // (shown, not necessarily on screen: on a phone layout the program list is below the 3D view)
    'the keyboard hint is shown': !matchMedia('(hover: hover) and (pointer: fine)').matches || Boolean(q('.kvx-empty-keys')?.getClientRects().length),
  }));

  focusGame();
  click(q('.kvx-run'));
  await sleep(350);
  await step('Run with an empty program', () => ({
    'the empty-program note is on screen': onScreen(q('.kvx-inline-hint')),
  }));

  // A command visibly travels into the program (and back out on undo).
  click(q('.kvx-pad .up'));
  await sleep(120);
  await step('a command flies from the pad into the program', () => ({
    'a copy is on its way': Boolean(q('.kvx-fly')),
    'its slot waits until it lands': Boolean(q('.kvx-program li.kvx-arriving')),
  }));
  await sleep(500);
  await step('the command has landed', () => ({
    'nothing is left mid-air': !q('.kvx-fly'),
    'the command shows in the program': document.querySelectorAll('.kvx-program:not(.kvx-pool) .kvx-chip').length === 1 && !q('.kvx-program li.kvx-arriving'),
    'the route preview is drawn': game().dataset.route === 'clear',
  }));
  focusGame();
  press('p');
  await step('Path off hides the route preview', () => ({ 'the route is hidden': game().dataset.route === 'hidden' }));
  press('p');
  await step('Path on shows it again', () => ({ 'the route is back': game().dataset.route === 'clear' }));
  // Interrupted flights: three quick presses, then undo while they are still in the air.
  for (let i = 0; i < 3; i++) click(q('.kvx-pad .up'));
  focusGame();
  press('Backspace');
  await step('undo while commands are in the air', () => ({
    'every copy has landed or left': document.querySelectorAll('.kvx-fly').length <= 1,
    'no slot is left waiting': !q('.kvx-program li.kvx-arriving'),
    'the program has the right count': document.querySelectorAll('.kvx-program:not(.kvx-pool) .kvx-chip').length === 3,
  }));
  await sleep(500);
  focusGame();
  for (let i = 0; i < 4; i++) press('Backspace');
  await sleep(500);

  // Into a rock: right, forward, left, forward (mission 1 has a rock at square 2 of row 4).
  focusGame();
  for (const k of ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowUp']) press(k);
  await step('the route preview warns before the crash', () => ({ 'it marks where the rover would hit the rock': game().dataset.route === 'blocked' }));
  press('Enter');
  await step('the preview steps aside when the run starts', () => ({ 'the route is hidden while the rover drives': game().dataset.route === 'hidden' }), { within: 0 });
  await step('run into a rock (checked while it runs)', null, { during: running, smooth: true });
  await step('after the crash', () => ({ 'telemetry shows an ERROR line': /ERROR/.test(q('.kvx-log')?.textContent || '') }));

  // Off the map: reset, clear, turn left (west) and drive off the edge.
  focusGame();
  press('r');
  for (let i = 0; i < 8; i++) press('Backspace');
  for (const k of ['ArrowLeft', 'ArrowUp']) press(k);
  press('Enter');
  await step('drive off the map (checked while it runs)', null, { during: running, smooth: true });

  // Win mission 1 and open the checkpoint.
  focusGame();
  press('r');
  for (let i = 0; i < 8; i++) press('Backspace');
  const keys = { forward: 'ArrowUp', left: 'ArrowLeft', right: 'ArrowRight' };
  for (const c of M.shortestRoute(M.MISSIONS[0])) press(keys[c]);
  press('Enter');
  await step('winning run (checked while it runs)', null, { during: running, smooth: true });
  await waitFor(() => q('.kvx-dock.open'), 6000);
  await sleep(600);
  await step('checkpoint panel after a win', () => ({
    'checkpoint panel is open': Boolean(q('.kvx-dock.open')),
    'all answers are on screen': [...document.querySelectorAll('.kvx-answer')].every(onScreen),
  }));

  const answers = [...document.querySelectorAll('.kvx-answer')];
  click(answers.find((b, i) => i === M.MISSIONS[0].check.answer));
  await sleep(500);
  await step('checkpoint answered', () => ({ 'Next mission is on screen': onScreen([...document.querySelectorAll('.kvx-dock .kvx-run')][0]) }));

  focusGame();
  press('Escape');
  await sleep(600);
  await step('checkpoint folded to the pill', () => ({ 'the pill is on screen': onScreen(q('.kvx-dock-pill')) }));

  // Switch language inside the game, then back.
  const langBtn = () => [...document.querySelectorAll('.kvx-head-right .kvx-tool')].find((b) => /Telugish|English/.test(b.textContent + b.title));
  click(langBtn());
  await sleep(700);
  await step('game in Telugish', () => ({ 'still in the game': game().classList.contains('focus'), 'the text changed': /Nee|Mission 1 \//.test(game().textContent) }));
  click(langBtn());
  await sleep(500);

  // The demo: check the caption and cursor while it plays, jump a beat each way, then skip it.
  click(q('.kvx-tabs .kvx-tab'));
  await sleep(500);
  focusGame();
  press('?');
  await step('how-to-play demo (checked while it plays)', null, { during: () => game().classList.contains('demoing'), for: 5000 });
  // Resting the mouse on the caption pauses the demo; moving away continues.
  const tipEl = q('.kvx-tip');
  tipEl.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
  await step('demo: pointer on the caption pauses it', () => ({
    'the caption shows it is paused': tipEl.classList.contains('paused'),
    'it says why': /move|jarupu/i.test(q('.kvx-tip-hint')?.textContent || ''),
  }));
  tipEl.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
  await step('demo: moving away continues it', () => ({ 'no longer paused': !tipEl.classList.contains('paused') }));
  focusGame();
  press('ArrowRight');
  await sleep(400);
  press('ArrowLeft');
  await sleep(600);
  await step('demo: Next and Previous keep it playing', () => ({
    'the demo is still on': game().classList.contains('demoing'),
    'its caption is on screen': onScreen(q('.kvx-tip.show')),
  }));
  focusGame();
  press('Escape');
  await sleep(600);
  await step('demo skipped with Esc', () => ({
    'the demo has stopped': !game().classList.contains('demoing'),
    'the program was reset': !document.querySelector('.kvx-program .kvx-chip'),
    'the cursor is gone': !q('.kvx-cursor.show'),
  }));

  // Explain: the teacher walk-through (E). It points at things, talks, and never touches the program.
  focusGame();
  press('ArrowUp');
  await sleep(400);
  press('e');
  await step('Explain walk-through (checked while it plays)', () => ({
    'it is labelled EXPLAIN': /EXPLAIN/.test(q('.kvx-demo b')?.textContent || ''),
    'its caption is on screen': onScreen(q('.kvx-tip.show')),
    'the spotlight shows what it talks about': Boolean(q('.kvx-spotlight.show')),
  }), { during: () => game().classList.contains('demoing'), for: 6000 });
  focusGame();
  press('Escape');
  await sleep(600);
  await step('Explain stopped with Esc; the program is kept', () => ({
    'the walk-through has stopped': !game().classList.contains('demoing'),
    'the player’s command is still there': document.querySelectorAll('.kvx-program:not(.kvx-pool) .kvx-chip').length === 1,
  }));

  // Notes: slide in from the right; on wide screens they take the telemetry column, not the game.
  focusGame();
  if (!q('.kvx-notes.open')) press('n'); // on wide screens Explain has already opened them
  await sleep(600);
  await step('notes open beside the game', () => {
    const panel = q('.kvx-notes')?.getBoundingClientRect();
    const stage = q('.kvx-stage')?.getBoundingClientRect();
    return {
      'the notes panel is on screen': onScreen(q('.kvx-notes.open .kvx-notes-head')),
      'it shows this mission’s note': /Mission 1/.test(q('.kvx-notes-title')?.textContent || ''),
      'on a wide screen it does not cover the 3D view': innerWidth <= 1000 || (panel && stage && panel.left >= stage.right - 1),
    };
  });
  click(q('.kvx-notes-head .kvx-notes-btn'));
  await sleep(600);
  await step('notes expanded to full screen', () => ({ 'the notes fill the game': Boolean(q('.kvx-notes.full')) && q('.kvx-notes').getBoundingClientRect().width >= game().getBoundingClientRect().width - 1 }));
  focusGame();
  press('Escape');
  await sleep(400);
  press('Escape');
  await sleep(600);
  await step('Esc folds the notes, then closes them', () => ({ 'the notes are closed': !q('.kvx-notes.open'), 'still in the game': game().classList.contains('focus') }));

  focusGame();
  press('Escape');
  await sleep(800);
  await step('back on the page', () => ({ 'focus mode is off': !game().classList.contains('focus'), 'game is back in the page': Boolean(q('.prose .kvx')) }));
}
