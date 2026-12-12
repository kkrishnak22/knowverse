// Part of the rover game (rover-game.js): running the program: step by step, the result, the prediction and the countdown.
// Every part shares one `game` object, holding the game's
// values (game.mi, game.busy …), its screen pieces and its functions.

import { make, showInside, makeIcon } from '../../shared/page-pieces.js';
import { chosenLanguage } from '../../shared/language.js';
import { frameLoop, MOVING, RESTING } from '../../shared/motion/frame-loop.js';
import { simulate, parseProgram } from './game-rules.js';
import { termify } from '../../notes/underlined-words.js';
import { t, SPEEDS } from './rover-game-basics.js';

/** Adds running the program: step by step, the result, the prediction and the countdown to the game. */
export function addTheRunning(game) {
  const { controls, flash, flights, later, level, m, pickBar, sfx, signal, solved } = game;
  /** Turn the current program into simulated steps. Returns false if there is nothing to run. */
  function prepare() {
    const mission = m();
    let cmds;
    let lineOf;
    let lines = 0;
    if (mission.mode === 'code') {
      game.addLog(t('sending'));
      const parsed = parseProgram(game.code, chosenLanguage());
      if (!parsed.ok) {
        const { error } = parsed;
        game.addLog(error.message, 'bad');
        game.addLog(error.hint, 'acc');
        game.say(error.plainEnglish ? t('noEnglish') : t('unknownCmd'), 'bad');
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
      cmds = [...game.program];
      lineOf = cmds.map((_, i) => i);
    }
    if (!cmds.length) {
      game.addLog(t('noInstructions'), 'bad');
      // Say it where the player is looking: under their (empty) program, not on the 3D view.
      game.hintProgram(mission.mode === 'code' ? t('emptyCode') : t('emptyRun'));
      sfx.error();
      return false;
    }
    game.runs++;
    game.scene?.reset();
    game.exec = { sim: simulate(mission, cmds), i: 0, lineOf, cmds, lines };
    return true;
  }

  async function runAll() {
    if (game.busy || game.won) return;
    if (!game.demoing) game.dismissTurn();
    flights.finishAll(); // the program runs as the player sees it, every command in its slot
    if (!game.focused) game.enterFocus(); // a run is watched: open the game across the window first
    game.showTele('log');
    const mission = m();
    if (!game.exec) {
      if (!prepare()) return;
      if (mission.delay) {
        game.busy = true;
        game.renderControls();
        game.addLog(t('locked'), 'acc');
        await predict();
        if (game.disposed) return;
        if (!game.exec) return void ((game.busy = false), game.renderControls()); // the demo was skipped mid-prediction
        await countdown();
        if (game.disposed) return;
      }
    }
    game.busy = true;
    game.renderControls();
    while (game.exec && game.exec.i < game.exec.sim.steps.length && !game.disposed) await stepOnce();
    if (game.exec && !game.disposed) finish();
    game.busy = false;
    if (!game.disposed) game.renderControls();
  }

  async function runStep() {
    if (game.busy || game.won || m().delay) return;
    if (!game.focused) game.enterFocus();
    if (!game.exec && !prepare()) return;
    game.busy = true;
    game.renderControls();
    await stepOnce();
    if (game.exec && game.exec.i >= game.exec.sim.steps.length) finish();
    game.busy = false;
    if (!game.disposed) game.renderControls();
  }

  async function stepOnce() {
    const step = game.exec.sim.steps[game.exec.i];
    game.renderControls();
    game.addLog(`T+${String(game.exec.i + 1).padStart(2, '0')}  ${step.cmd}()`);
    if (step.event === 'turn') {
      sfx.turn();
      game.say(t('say')[step.cmd]);
    } else if (step.event === 'move') {
      sfx.move();
    }
    await game.scene?.play(step, SPEEDS[game.speed].ms);
    if (game.disposed || !game.exec) return;
    if (step.sample) {
      sfx.pick();
      game.say(t('say').sample, 'ok');
      game.addLog(t('sampleLog'), 'ok');
    }
    if (step.event === 'crash' || step.event === 'offmap') {
      sfx.crash();
      flash.classList.remove('on');
      void flash.offsetWidth;
      flash.classList.add('on');
      game.say(t('say')[step.event], 'bad');
      game.addLog(step.event === 'crash' ? t('crashLog') : t('offmapLog'), 'bad');
    }
    game.exec.i++;
  }

  function finish() {
    const mission = m();
    const { sim, cmds, lines } = game.exec;
    game.exec = null;
    game.lastResult = sim;
    if (game.prediction) {
      const hitIt = game.prediction.x === sim.end.x && game.prediction.y === sim.end.y;
      game.addLog(hitIt ? t('predRight') : t('predWrong'), hitIt ? 'ok' : 'acc');
    }
    if (sim.reached) {
      game.won = true;
      if (mission.delay) game.finalProgram = cmds;
      sfx.win();
      game.say(t('flagReached'), 'ok');
      game.addLog(t('success'), 'ok');
      game.scene?.celebrate();
      solved.add(game.mi);
      level?.onProgress?.('try');
      later(() => game.debrief(sim, { cmds, runs: game.runs, lines }), 1100);
    } else if (!game.demoing) {
      if (!sim.crashed) {
        game.addLog(t('notAtFlag'), 'bad');
        game.say(t('notFlagSay'));
        sfx.error();
      }
      if (mission.delay) game.addLog(t('delayFix'), 'acc');
    }
    game.renderControls();
  }

  function resetRun() {
    if (game.busy) return;
    game.won = false; // after a win, Reset lets the player drive the mission again
    game.exec = null;
    game.prediction = null;
    game.scene?.reset();
    game.addLog(t('backAtStart'));
    game.renderControls();
  }

  /** Mission 4: ask where the rover will stop before the signal arrives. */
  function predict() {
    return new Promise((resolve) => {
      if (!game.scene) return resolve();
      const done = (tile) => {
        game.cancelPick = null;
        game.scene.setPicking(false);
        pickBar.classList.remove('show');
        if (tile) {
          game.prediction = tile;
          game.scene.setPrediction(tile);
          game.addLog(t('predLogged', tile.x + 1, tile.y + 1), 'acc');
        }
        resolve();
      };
      showInside(pickBar,
        make('span', {}, makeIcon('target'), make('span', {}, termify(t('pickPrompt')))),
        make('button', { class: 'kvx-btn small', type: 'button', onclick: () => done(null) }, t('skip')));
      pickBar.classList.add('show');
      game.cancelPick = () => done(null);
      game.scene.opts.onPick = (tile) => (sfx.add(), done(tile));
      game.scene.setPicking(true);
    });
  }

  /** Mission 4: the 20-minute signal delay, compressed into a few seconds. */
  function countdown() {
    return new Promise((resolve) => {
      const time = make('b', {}, '20:00');
      showInside(signal,
        make('div', { class: 'kvx-signal-row' }, make('span', { class: 'kvx-planet earth' }, 'Earth'), make('div', { class: 'kvx-beam' }, make('i')), make('span', { class: 'kvx-planet mars' }, 'Mars')),
        make('div', {}, t('inTransit'), time));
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
        if (elapsed < total && !game.disposed) return MOVING;
        ticker.remove();
        time.textContent = '00:00';
        later(() => {
          signal.classList.remove('show');
          game.addLog(t('received'), 'acc');
          resolve();
        }, 450);
        return RESTING;
      });
    });
  }

  Object.assign(game, { prepare, runAll, runStep, stepOnce, finish, resetRun, predict, countdown });
}
