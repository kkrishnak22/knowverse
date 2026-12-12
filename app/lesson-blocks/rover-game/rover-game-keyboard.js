// Part of the rover game (rover-game.js): the keys that play the game.
// Every part shares one `game` object, holding the game's
// values (game.mi, game.busy …), its screen pieces and its functions.

/** Adds the keys that play the game to the game. */
export function addTheKeyboard(game) {
  const { director, dock, final, listeners, m, root, sfx, signal } = game;
  root.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('button, textarea, input, select, a')) root.focus({ preventScroll: true });
  }, { signal: listeners.signal });

  // Keys work while the game has the screen (focus mode) or keyboard focus.
  document.addEventListener('keydown', whenAKeyIsPressed, { signal: listeners.signal });

  function whenAKeyIsPressed(e) {
    if (!game.focused && !root.contains(document.activeElement)) return;
    if (!game.started) return; // the cover is up: its buttons work as normal buttons
    const tag = e.target.tagName;
    const typing = tag === 'TEXTAREA' || tag === 'INPUT';
    if (e.key === 'Escape') {
      if (game.demoing) game.stopDemo();
      else if (game.notesFull) game.setNotesFull(false);
      else if (game.notesOpen) game.setNotesOpen(false);
      else if (dock.classList.contains('open')) game.setDockOpen(false);
      else if (document.fullscreenElement) return; // the browser leaves full screen first
      else if (game.focused && !typing) game.exitFocus();
      return;
    }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (game.demoing) {
      if (e.key === ' ') { e.preventDefault(); director.togglePause(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); if (game.demoBeat > 0) director.prev(); }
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
      game.addCommand(cmd);
      return;
    }
    const actions = {
      Backspace: () => game.undoCommand(),
      r: () => game.resetRun(),
      v: () => game.setView(game.view === 'mission' ? 'plan' : 'mission'),
      '+': () => game.scene?.zoomBy(0.8),
      '=': () => game.scene?.zoomBy(0.8),
      '-': () => game.scene?.zoomBy(1.25),
      0: () => game.scene?.recenter(),
      '?': () => game.runDemo(),
      h: () => game.runDemo(),
      e: () => game.runTeach(),
      n: () => game.setNotesOpen(!game.notesOpen),
      m: () => (sfx.toggle(), game.renderTools()),
      p: () => !m().delay && game.togglePath(),
      f: () => game.toggleFullscreen(),
    };
    if (tag !== 'BUTTON') {
      actions.Enter = () => game.runAll();
      actions[' '] = () => game.runStep();
    }
    if (actions[key]) {
      e.preventDefault();
      actions[key]();
    }
  }
}
