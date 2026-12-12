// Part of the rover game (rover-game.js): the command chips: tapping, dragging and flying them into the program.
// Every part shares one `game` object, holding the game's
// values (game.mi, game.busy …), its screen pieces and its functions.

import { make, makeIcon } from '../../shared/page-pieces.js';
import { t, KEY_FOR, CMD } from './rover-game-basics.js';

/** Adds the command chips: tapping, dragging and flying them into the program to the game. */
export function addTheProgramChips(game) {
  const { arriving, controls, flights, m, sfx } = game;
  const canEdit = () => !game.busy && !game.exec && !game.won;

  function chip(cmd, where, index) {
    const c = CMD[cmd];
    return make('button', {
      class: 'kvx-chip', type: 'button', draggable: 'true', title: t('cmdTip')[cmd], 'data-cmd': cmd,
      ondragstart: (e) => {
        e.dataTransfer.setData('text/plain', JSON.stringify({ where, index, cmd }));
        e.dataTransfer.effectAllowed = where === 'palette' ? 'copy' : 'move';
      },
      onclick: () => clickChip(where, index, cmd),
    }, makeIcon(c.ico), c.label, where === 'palette' && m().mode === 'build' && make('kbd', {}, KEY_FOR[cmd]));
  }

  /**
   * Add or remove a command. `from` is the element it was picked from (a command, a pad button);
   * leave it out to use the command's own button, or pass false for no animation (a drag-and-drop
   * already showed the move).
   */
  function clickChip(where, index, cmd, from) {
    if (!canEdit()) return;
    if (!game.demoing) game.dismissTurn();
    const order = m().mode === 'order';
    flights.finishAll(); // anything still in the air lands before the program changes
    let source = from;
    if (where === 'palette') {
      if (game.program.length >= 30) return;
      source ??= controls.querySelector(`.kvx-palette .kvx-chip[data-cmd="${cmd}"]`);
      game.program.push(cmd);
      sfx.add();
    } else if (where === 'pool') {
      source ??= controls.querySelectorAll('.kvx-pool .kvx-chip')[index];
      game.program.push(game.pool.splice(index, 1)[0]);
      sfx.add();
    } else {
      source ??= programChips()[index];
      const [removed] = game.program.splice(index, 1);
      if (order) game.pool.push(removed);
      sfx.remove();
    }
    const fromRect = source ? source.getBoundingClientRect() : null;
    const look = source && source.classList?.contains('kvx-chip') ? source : null; // source may be false (no animation)
    if (where !== 'program' && fromRect) arriving.add(game.program.length - 1);
    game.renderControls();
    if (!fromRect) return;
    if (where === 'program') {
      // Back where it came from: the mixed-up pile, or the command it was copied from.
      const home = order ? [...controls.querySelectorAll('.kvx-pool .kvx-chip')].at(-1) : controls.querySelector(`.kvx-palette .kvx-chip[data-cmd="${cmd}"]`);
      flights.fly(fromRect, home, { look, leave: true });
    } else {
      const slot = game.program.length - 1;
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
      const into = target === 'program' ? game.program : game.pool;
      if (data.where === 'palette') {
        if (target !== 'program' || game.program.length >= 30) return;
        game.program.splice(at, 0, data.cmd);
      } else {
        const from = data.where === 'program' ? game.program : game.pool;
        const [moved] = from.splice(data.index, 1);
        if (from === into && data.index < at) at--;
        into.splice(at, 0, moved);
      }
      sfx.add();
      game.renderControls();
    });
  }

  Object.assign(game, { canEdit, programChips, chip, clickChip, land, dropZone });
}
