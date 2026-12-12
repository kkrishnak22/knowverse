// Part of the rover game (rover-game.js): the steps of the "Show me how" demo, where a ghost cursor drives the real controls.
// Every part shares one `game` object, holding the game's
// values (game.mi, game.busy …), its screen pieces and its functions.

import { chosenLanguage } from '../../shared/language.js';
import { simulate, parseProgram } from './game-rules.js';
import { t } from './rover-game-basics.js';

/** Adds the steps of the "Show me how" demo, where a ghost cursor drives the real controls to the game. */
export function addTheDemoBeats(game) {
  const { controls, demoStep, director, flights, log, m, padKeys, pickBar, root, runFab, viewport } = game;
  /** Back to an untouched mission: empty program, rover at the start, fresh telemetry. */
  function resetEditor(message) {
    flights.finishAll();
    const mission = m();
    game.won = false;
    game.exec = null;
    game.busy = false;
    game.prediction = null;
    game.runs = 0;
    game.program = [];
    game.pool = mission.pool ? [...mission.pool] : [];
    game.code = mission.starter || '';
    game.scene?.reset();
    game.clearLog();
    if (message) game.addLog(message, 'acc');
    game.renderControls();
  }

  // Each demo uses the real controls through a ghost cursor, with the explanation beside it; most steps say a
  // line, then point (pointAt) or press a pad key (pressThePadKey). Demo programs never solve the mission.
  const explain = (text, step = 0, total = 0, key = '') => {
    const badge = total ? t('demoStepLabel', step, total) : t('demo');
    demoStep.textContent = badge;
    director.say(text, { badge, key });
  };
  const pauseRead = (ms = 2400) => director.sleep(ms, { holdInStep: true });
  const find = (sel) => controls.querySelector(sel) || root.querySelector(sel);
  const programList = () => find('.kvx-program:not(.kvx-pool)');
  const insButton = (label) => [...controls.querySelectorAll('.kvx-ins')].find((b) => b.textContent === label);
  function pointAt(words, whereTo, moveFor, readFor, key) {
    return async (step, total) => {
      explain(words, step, total, key);
      await director.moveTo(whereTo(), moveFor);
      await pauseRead(readFor);
    };
  }
  function pressThePadKey(words, command, pressFor, readFor, key) {
    return async (step, total) => {
      explain(words, step, total, key);
      await director.click(padKeys[command], pressFor);
      game.addCommand(command);
      await pauseRead(readFor);
    };
  }

  /** Where a map square is, in the root's coordinates (for pointing at it). */
  function tilePoint(t) {
    const p = game.scene.tileOnScreen(t.x, t.y);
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
          await game.runAll();
          await director.sleep(500);
        },
        setup: () => {
          const sim = simulate(m(), game.program.length ? game.program : (parseProgram(game.code, chosenLanguage()).cmds || []));
          sim.steps.forEach((s, idx) => {
            game.addLog(`T+${String(idx + 1).padStart(2, '0')} ${s.cmd}()`);
            if (s.sample) game.addLog(t('sampleLog'), 'ok');
          });
        },
      },
      { run: pointAt(after, () => log, 1050, 3000, t('telemetry')) },
    ];
  }

  function buildBeats() {
    return [
      {
        run: pointAt(t('d').buildCommands, () => find('.kvx-palette'), 1050, 2400),
      },
      {
        run: async (step, total) => {
          explain(t('d').buildDrag, step, total, 'forward()');
          await director.drag(find('.kvx-palette .kvx-chip[data-cmd="forward"]'), programList(), 1200);
          game.clickChip('palette', 0, 'forward', false); // the drag already showed the move
          await pauseRead(1600);
        },
        setup: () => game.program.push('forward'),
      },
      {
        run: pressThePadKey(t('d').buildPad, 'forward', 1100, 2200, '↑ forward()'),
        setup: () => game.program.push('forward'),
      },
      {
        run: pressThePadKey(t('d').buildTurn, 'right', 950, 2400, '← / →'),
        setup: () => game.program.push('right'),
      },
      {
        run: pointAt(t('d').buildProgram, programList, 1000, 2500),
      },
      ...runBeatsForRun(t('d').buildRun, t('d').buildAfter),
    ];
  }

  function orderBeats() {
    return [
      {
        run: pointAt(t('d').orderWrong, () => find('.kvx-pool'), 1050, 2400),
      },
      {
        run: async (step, total) => {
          explain(t('d').orderTap, step, total);
          await director.click(find('.kvx-pool .kvx-chip'), 950);
          game.clickChip('pool', 0, game.pool[0]);
          await pauseRead(1500);
        },
        setup: () => game.program.push(game.pool.shift()),
      },
      {
        run: pointAt(t('d').orderMoves, () => find('.kvx-program:not(.kvx-pool) .kvx-chip'), 950, 2200),
      },
      {
        run: async (step, total) => {
          explain(t('d').orderBack, step, total);
          await director.press();
          game.clickChip('program', 0, game.program[0]);
          await pauseRead(2000);
        },
        setup: () => game.pool.push(game.program.shift()),
      },
      {
        run: pressThePadKey(t('d').orderPad, 'forward', 1100, 2200, '↑ forward()'),
        setup: () => {
          const i = game.pool.indexOf('forward');
          if (i >= 0) game.program.push(game.pool.splice(i, 1)[0]);
        },
      },
      {
        run: pointAt(t('d').orderRun, () => runFab, 1000, 2600, t('run')),
      },
    ];
  }

  function codeBeats() {
    return [
      {
        run: async (step, total) => {
          game.code = '';
          game.renderControls();
          explain(t('d').codeWrite, step, total);
          await director.moveTo(find('textarea'), 1050);
          await pauseRead(2400);
        },
        setup: () => { game.code = ''; },
      },
      {
        run: async (step, total) => {
          explain(t('d').codeInsert, step, total, 'forward()');
          for (const label of ['forward()', 'left()', 'forward()']) {
            await director.click(insButton(label), 850);
            game.insert(label);
            await director.sleep(750);
          }
          await pauseRead(1400);
        },
        setup: () => { game.code = 'forward()\nleft()\nforward()'; },
      },
      {
        run: pointAt(t('d').codeThree, () => insButton('forward(3)'), 900, 2400, 'forward(3)'),
      },
      ...runBeatsForRun(t('d').codeRun, t('d').codeAfter),
    ];
  }

  function delayBeats() {
    const cmds = ['forward', 'forward'];
    const stop = simulate(m(), cmds).end;
    return [
      {
        run: pointAt(t('d').delaySame, () => find('.kvx-palette'), 1050, 2500),
      },
      {
        run: async (step, total) => {
          explain(t('d').delayBuild, step, total, '↑');
          for (const cmd of cmds) {
            await director.click(padKeys[cmd], 950);
            game.addCommand(cmd);
            await director.sleep(700);
          }
          await pauseRead(1200);
        },
        setup: () => game.program.push(...cmds),
      },
      {
        run: async (step, total) => {
          explain(t('d').delayTransmit, step, total, t('transmit'));
          await director.click(runFab, 1000);
          const running = game.runAll();
          if (game.scene) {
            while (!pickBar.classList.contains('show')) await director.sleep(80);
            explain(t('d').delayPick, step, total);
            await director.moveTo(tilePoint(stop), 1200);
            await pauseRead(1600);
            await director.press();
            game.scene.opts.onPick?.(stop);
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

  Object.assign(game, { explain, pauseRead, find, programList, insButton, resetEditor, pointAt, pressThePadKey, tilePoint, runBeatsForRun, buildBeats, orderBeats, codeBeats, delayBeats });
}
