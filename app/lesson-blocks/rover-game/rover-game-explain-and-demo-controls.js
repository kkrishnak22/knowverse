// Part of the rover game (rover-game.js): the rover's controls for Explain, its rail and subtitles, "your turn", and starting or ending the demo.
// Every part shares one `game` object, holding the game's
// values (game.mi, game.busy …), its screen pieces and its functions.

import { make, showInside, makeIcon } from '../../shared/page-pieces.js';
import { simulate } from './game-rules.js';
import { Interrupted } from './how-to-play-demo.js';
import { termify } from '../../notes/underlined-words.js';
import { t, CC_KEY } from './rover-game-basics.js';

/** Adds the rover's controls for Explain, its rail and subtitles, "your turn", and starting or ending the demo to the game. */
export function addTheExplainAndDemoControls(game) {
  const { demoPrevBtn, demoTag, director, ideaStage, level, m, padKeys, rail, railActs, railStep, railText, railTitle, root, runFab, sfx, viewport } = game;
  /**
   * The real rover, for Explain's idea scenes (./idea-explainer.js): put it back at the start, mark a
   * square, find a square on screen, and act out instructions step by step on the demo's clock.
   * endTeach() puts the world back the way the player left it.
   */
  function roverControls() {
    if (!game.scene) return null;
    return {
      reset: () => (game.scene.reset(), game.scene.setPath(null)),
      start: () => m().start,
      /** Camera: 'close' on the rover's square, 'follow' it as it drives, 'wide' for the whole map. */
      shot: (kind) => {
        const [x, y] = m().start;
        if (kind === 'close') game.scene.focus(x, y);
        else if (kind === 'follow') game.scene.followRover();
        else game.scene.recenter();
      },
      tileAt: (cx, cy) => game.scene.tileAt(cx, cy),
      mark: (t) => game.scene.setPrediction(t ? { x: t[0], y: t[1] } : null),
      client: (t) => {
        const p = game.scene.tileOnScreen(t[0], t[1]);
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
          await Promise.all([game.scene.play(step, ms), tween(fast ? 160 : step.event === 'turn' ? 600 : 760)]);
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
      make('li', { class: state, 'aria-current': state === 'now' ? 'step' : null },
        make('b', {}, state === 'done' ? makeIcon('check') : String(n)), make('span', {}, label, sub ? make('small', {}, sub) : null));
    const state = (i) => (i < index ? 'done' : i === index ? 'now' : '');
    showInside(railActs,
      make('li', { class: 'kvx-rail-group' }, t('actIdea')),
      titles.map((title, i) => row(title, state(i), i + 1)),
      make('li', { class: 'kvx-rail-group' }, t('actScreen')),
      row(t('railTour'), screenAt < 0 ? '' : turnNow ? 'done' : 'now', ideaCount + 1, screenAt >= 0 && !turnNow ? t('railStepOf', screenAt + 1, stepCount - 1) : ''),
      row(t('actTurn'), turnNow ? 'now' : '', ideaCount + 2));
    railStep.textContent = '';
    railText.textContent = '';
    showInside(rail.lastChild,
      make('button', { class: 'kvx-rail-cc', type: 'button', 'aria-pressed': String(game.subtitlesOn), onclick: () => toggleSubtitles() }, makeIcon('message'), game.subtitlesOn ? t('ccOn') : t('ccOff')),
      make('span', {}, t('railHint')));
  }

  /** Subtitles (CC) in Explain's idea scenes: off by default (voice + pictures teach best), remembered. */
  function toggleSubtitles() {
    game.subtitlesOn = !game.subtitlesOn;
    try {
      localStorage.setItem(CC_KEY, game.subtitlesOn ? '1' : '0');
    } catch {
      /* private window: it lasts for this visit */
    }
    ideaStage.subtitles(game.subtitlesOn);
    const btn = rail.querySelector('.kvx-rail-cc');
    if (btn) {
      showInside(btn, makeIcon('message'), game.subtitlesOn ? t('ccOn') : t('ccOff'));
      btn.setAttribute('aria-pressed', String(game.subtitlesOn));
    }
  }

  function endTeach(message) {
    game.hushTeach();
    game.markNote(null);
    director.cancel();
    ideaStage.show(false);
    // The idea scenes drove the rover and the camera: put both back and redraw the player's route.
    game.scene?.reset();
    game.scene?.recenter();
    game.pathKey = '';
    game.updatePath();
    game.demoing = false;
    root.classList.remove('demoing', 'lesson', 'idea');
    demoTag.textContent = t('demo');
    if (message) game.addLog(message, 'acc');
    if (message === t('teachDone')) level?.onProgress?.('idea');
    game.renderControls(); // the player's program is exactly as they left it
    showTurn(); // finished or skipped, the player is told what to do next
  }

  /**
   * "Your turn": after Explain, three plain steps for this mission (MISSIONS[i].steps) and what to
   * do if stuck. It slides up in the dock, folds to a pill, and goes away once the player starts
   * (adds a command, types, runs) or changes mission. A checkpoint on show is never replaced.
   */
  function showTurn() {
    if (game.disposed || game.won || (game.dockKind && game.dockKind !== 'turn')) return;
    const mission = m();
    if (!mission.steps?.length) return;
    game.showDock('turn', t('turnKicker'), t('turnTitle', game.mi + 1), [
      make('ol', { class: 'kvx-turn-steps' }, mission.steps.map((s) => make('li', {}, termify(s)))),
      make('p', { class: 'kvx-turn-note' }, t('turnDemoNote')),
      make('div', { class: 'kvx-actions' },
        make('button', { class: 'kvx-run', type: 'button', onclick: () => game.setDockOpen(false) }, makeIcon('play'), t('turnStart')),
        make('button', { class: 'kvx-btn', type: 'button', onclick: () => (game.hideDock(), game.runTeach()) }, makeIcon('learn'), t('turnAgain')),
        make('button', { class: 'kvx-btn', type: 'button', onclick: () => (game.hideDock(), runDemo()) }, makeIcon('eye'), t('turnDemo'))),
    ], t('turnPill'));
  }
  /** The player has started: the "Your turn" panel has done its job. */
  function dismissTurn() {
    if (game.dockKind === 'turn') game.hideDock();
  }

  /** Play the demo for this mission. */
  async function runDemo() {
    if (game.demoing || game.busy) return;
    game.played = true;
    game.setDockOpen(false);
    game.enterFocus();
    await game.sceneReady; // the demo points at the 3D world, so wait for it
    if (game.disposed || game.demoing) return;
    game.resetEditor();
    game.demoing = true;
    root.classList.add('demoing');
    game.showTele('log');
    director.start({
      hints: { paused: t('demoPausedHint'), step: t('demoStepHint'), hover: t('demoHoverHint') },
      onState: () => game.syncDemoControls(),
    });
    try {
      await director.sleep(600);
      const mission = m();
      const beats = mission.mode === 'order' ? game.orderBeats()
        : mission.mode === 'code' ? game.codeBeats()
        : mission.delay ? game.delayBeats()
        : game.buildBeats();
      const yourTurn = mission.mode === 'code' ? [t('d').yourTurnCode, runFab] : [t('d').yourTurn, padKeys.forward];
      beats.push({ run: game.pointAt(yourTurn[0], () => yourTurn[1], 1000, 2400) });
      await director.play(beats, {
        onBeat: (i) => {
          game.demoBeat = i;
          demoPrevBtn.disabled = i === 0;
        },
        // Next / Previous: back to an untouched mission; play() then applies the beats before it.
        onJump: () => {
          game.cancelPick?.();
          game.resetEditor();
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
    if (game.demoing) director.cancel();
  }

  function endDemo(message) {
    director.cancel();
    game.cancelPick?.();
    game.demoing = false;
    root.classList.remove('demoing');
    game.resetEditor(message);
  }

  Object.assign(game, { roverControls, drawRail, toggleSubtitles, endTeach, showTurn, dismissTurn, runDemo, stopDemo, endDemo });
}
