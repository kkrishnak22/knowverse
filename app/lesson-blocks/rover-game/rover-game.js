// The rover game: drive a Mars rover with a program, and learn what programming is.
//
//   ```kv-rover
//   ```
//
// Four missions each teach one part of the definition of programming. The player builds a
// program, runs it on a realistic 3D Mars landscape, and unlocks that part of the definition by
// answering a checkpoint question. A final round rebuilds the whole definition from memory and
// shows the player's own program written in Python.
//
// Learning design (see docs/learn-plan.md):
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
//   • Words a beginner may not know are underlined (app/notes/underlined-words.js); a Words tab lists them all.
//   • All text comes from ./game-words.js in English or Telugish (the top bar switch,
//     app/shared/language.js). Switching language re-renders the game in place; progress is kept.
//
// The rules live in ./game-rules.js (unit-tested), the missions in ./missions.js; the 3D world in
// ./mars-scene-3d.js, loaded only when the game scrolls into view.
//
// The game is one `game` object built by the parts below, one file each (see start-here.md):
// rover-game-state.js (its values), rover-game-screen.js (its pieces), then words-on-screen, messages,
// program-chips, controls, missions-and-notes, running, focus-mode, demo-beats, explain,
// explain-and-demo-controls, checkpoint-and-final and keyboard. This file puts them together and starts it.

import { MISSIONS } from './missions.js';
import { t } from './rover-game-basics.js';
import { setUpTheGameState } from './rover-game-state.js';
import { buildTheToolsAndNotes, buildTheStage, buildTheSidePanels, buildTheDockCoverAndFrame } from './rover-game-screen.js';
import { addTheWordsOnScreen } from './rover-game-words-on-screen.js';
import { addTheMessages } from './rover-game-messages.js';
import { addTheProgramChips } from './rover-game-program-chips.js';
import { addTheControls } from './rover-game-controls.js';
import { addTheMissionsAndNotes } from './rover-game-missions-and-notes.js';
import { addTheRunning } from './rover-game-running.js';
import { addTheFocusMode } from './rover-game-focus-mode.js';
import { addTheDemoBeats } from './rover-game-demo-beats.js';
import { addTheExplainWalkthrough } from './rover-game-explain.js';
import { addTheExplainAndDemoControls } from './rover-game-explain-and-demo-controls.js';
import { addTheCheckpointAndFinal } from './rover-game-checkpoint-and-final.js';
import { addTheKeyboard } from './rover-game-keyboard.js';

/**
 * @param {HTMLElement} el
 * @param {string} [src]  The block's text (unused: the game needs no settings).
 * @param {{ mission: number, onProgress?: (part: 'idea'|'try'|'quiz') => void, onFinish?: () => void, onExit?: () => void }} [level]
 *   Level mode (a level of the journey, app/learn/lesson-player/lesson-player.js): the game opens on one mission
 *   (index), across the window, and plays Explain at once; mission tabs are hidden; it reports
 *   each part for the level's stars (Explain watched, flag reached, checkpoint answered), its last
 *   button finishes the level, and leaving the game goes back to the journey map.
 */
export function mountRover(el, src = '', level = null) {
  const game = { el, level };
  setUpTheGameState(game);
  buildTheToolsAndNotes(game);
  buildTheStage(game);
  buildTheSidePanels(game);
  buildTheDockCoverAndFrame(game);
  addTheWordsOnScreen(game);
  addTheMessages(game);
  addTheProgramChips(game);
  addTheControls(game);
  addTheMissionsAndNotes(game);
  addTheRunning(game);
  addTheFocusMode(game);
  addTheDemoBeats(game);
  addTheExplainWalkthrough(game);
  addTheExplainAndDemoControls(game);
  addTheCheckpointAndFinal(game);
  addTheKeyboard(game);
  const { director, dock, final, flights, ideaStage, listeners, m, poster, posterText, root, signal, timers, viewport } = game;
  Object.assign(game, { relocalize, startGame, loadScene });

  // ---------------------------------------------------------------- start

  game.renderStatic();
  game.renderTools();
  game.showTele('log');
  game.loadMission(level ? level.mission : 0);
  if (level) {
    root.classList.add('level');
    startGame(true);
    game.sceneReady.then(() => !game.disposed && game.runTeach());
  }

  /** The language changed (top bar switch): redraw every word in place. Progress is kept. */
  function relocalize() {
    if (game.demoing) game.stopDemo();
    game.renderStatic();
    game.renderTools();
    game.renderMissionText();
    game.renderDefinition();
    game.renderControls();
    game.showTele(game.teleMode);
    if (game.dockKind === 'turn') {
      const open = dock.classList.contains('open');
      game.showTurn();
      game.setDockOpen(open);
    } else if (game.dockKind && game.lastDebrief) {
      const open = dock.classList.contains('open');
      game.debrief(...game.lastDebrief);
      game.setDockOpen(open);
    }
    if (final.classList.contains('show')) game.startFinal();
  }
  document.addEventListener('kv-lang-changed', relocalize, { signal: listeners.signal });

  /** Leave the cover: load the 3D world and open the game across the window. */
  function startGame(focus = true) {
    if (!game.started) {
      game.started = true;
      root.classList.remove('covered');
      game.sceneReady = loadScene();
    }
    if (focus) game.enterFocus();
  }

  // The 3D world (and the three.js bundle) loads only when the player asks for the game.
  async function loadScene() {
    try {
      const { MarsScene } = await import('./mars-scene-3d.js');
      if (game.disposed) return;
      game.scene = new MarsScene(viewport, { captureWheel: () => game.focused });
      game.scene.setMission(m());
      game.scene.setView(game.view);
      game.pathKey = '';
      game.updatePath();
      // Keep the loading picture up until the world is built, uploaded and compiled, so the first
      // thing the player sees is already smooth. Then build the other missions' landscapes.
      await game.scene.whenReady();
      if (game.disposed) return;
      poster.classList.add('gone');
      game.scene.prefetch(MISSIONS.map((x) => x.n));
    } catch (err) {
      console.error(err);
      posterText.textContent = t('noScene');
      poster.dataset.failed = '';
    }
  }

  // Leaving full screen with the browser's own controls keeps focus mode; refresh the buttons.
  document.addEventListener('fullscreenchange', () => game.renderTools(), { signal: listeners.signal });
  document.addEventListener('kv-words-changed', () => game.showTele(game.teleMode), { signal: listeners.signal });

  return stopEverything;

  /** Undo everything the game started: its timers, listeners, 3D world and focus mode. */
  function stopEverything() {
    game.disposed = true;
    game.unhydrateNotes?.();
    flights.finishAll();
    director.cancel();
    ideaStage.destroy();
    if (game.focused) {
      if (document.fullscreenElement === root) document.exitFullscreen?.().catch(() => {});
      root.remove();
      document.documentElement.classList.remove('kvx-locked');
    }
    listeners.abort();
    clearTimeout(game.bubbleTimer);
    timers.forEach(clearTimeout);
    game.scene?.dispose();
    game.scene = null;
  }
}
