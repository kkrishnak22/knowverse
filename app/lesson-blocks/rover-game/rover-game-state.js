// The rover game's state: its sound, its timers and every value it keeps while it is played.
// Part of the rover game (rover-game.js): every part shares one `game` object, holding the game's
// values (game.mi, game.busy …), its screen pieces and its functions.

import { createSound } from './rover-game-sound.js';

/** Adds the sound, timers and every value the game keeps while it is played to the game. */
export function setUpTheGameState(game) {
  const sfx = createSound();
  const listeners = new AbortController();
  const timers = new Set();
  const later = (fn, ms) => {
    const id = setTimeout(() => (timers.delete(id), fn()), ms);
    timers.add(id);
  };

  game.scene = null;
  game.disposed = false;
  game.mi = 0; // mission index
  game.program = []; // commands in the program (build and order modes)
  game.pool = []; // unplaced commands (order mode)
  game.code = '';
  game.runs = 0;
  game.exec = null; // { sim, i, lineOf, cmds, lines }
  game.busy = false;
  game.won = false;
  game.lastResult = null;
  game.prediction = null;
  game.speed = 1;
  game.view = 'mission';
  game.finalProgram = [];
  game.bubbleTimer = 0;
  game.focused = false; // focus mode: the game fills the screen
  game.placeholder = null; // keeps the game's place in the page while it is in focus mode
  game.demoing = false;
  game.cancelPick = null; // ends a pending mission 4 prediction
  const arriving = new Set(); // program slots whose command is still flying in (shown when it lands)
  const unlocked = new Set(); // missions whose checkpoint was answered
  const solved = new Set(); // missions where the rover reached the flag
  game.dockKind = null; // 'check' while the checkpoint panel has content, else null
  game.dockPillText = '';
  game.played = false; // the player has watched the demo or started building (stops the "Show me how" pulse)
  game.started = false; // the player has left the cover; until then nothing heavy is loaded
  game.sceneReady = null; // resolves once the 3D world is on screen (or has failed)

  Object.assign(game, { sfx, listeners, timers, later, arriving, unlocked, solved });
}
