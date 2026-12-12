// Part of the rover game (rover-game.js): the program controls, the drawn path, and adding or removing commands.
// Every part shares one `game` object, holding the game's
// values (game.mi, game.busy …), its screen pieces and its functions.

import { make, showInside, makeIcon } from '../../shared/page-pieces.js';
import { chosenLanguage } from '../../shared/language.js';
import { route, parseProgram } from './game-rules.js';
import { termify } from '../../notes/underlined-words.js';
import { BY_ID, wordText } from '../../notes/word-meanings.js';
import { t, hasKeyboard, CMD } from './rover-game-basics.js';

/** Adds the program controls, the drawn path, and adding or removing commands to the game. */
export function addTheControls(game) {
  const { arriving, canEdit, controls, flights, howBtn, m, padKeys, padUndo, resetBtn, resetFab, root, runBtn, runFab, sfx, stepBtn, stepFab, tip } = game;
  /**
   * Draw where the current program would drive, from the start (route() in ./game-rules.js).
   * Hidden while the rover runs, after a win, in mission 4, and when the player turns it off.
   */
  function updatePath() {
    if (!game.scene) return;
    const mission = m();
    let cmds = game.program;
    if (mission.mode === 'code') {
      const parsed = parseProgram(game.code, chosenLanguage());
      cmds = parsed.ok ? parsed.cmds.map((c) => c.cmd) : []; // a typo draws nothing rather than a wrong route
    }
    const show = game.showPath && !mission.delay && !game.busy && !game.exec && !game.won && cmds.length > 0; // exec: mid-run (step by step)
    const key = show ? `${game.mi}|${cmds.join(',')}` : '';
    if (key === game.pathKey) return;
    game.pathKey = key;
    const r = show ? route(mission, cmds) : null;
    game.scene.setPath(r);
    root.dataset.route = r ? (r.blocked ? 'blocked' : 'clear') : 'hidden'; // for the sweep and styling
  }

  function togglePath() {
    game.showPath = !game.showPath;
    try {
      localStorage.setItem('knowverse.path', game.showPath ? 'on' : 'off');
    } catch {
      /* storage blocked: it still works for this visit */
    }
    game.renderTools();
    updatePath();
  }

  function renderControls() {
    updatePath();
    const mission = m();
    const edit = canEdit();
    let body;
    if (mission.mode === 'code') {
      const highlight = game.exec ? game.exec.lineOf[Math.min(game.exec.i, game.exec.lineOf.length - 1)] : -1;
      body = [
        make('div', { class: 'kvx-hint cmd' }, termify(hasKeyboard() ? t('hintInsertType') : t('hintInsert'))),
        make('div', { class: 'kvx-palette' }, ['forward()', 'left()', 'right()', 'forward(3)'].map((s) =>
          make('button', { class: 'kvx-ins', type: 'button', disabled: !edit, title: s === 'forward(3)' ? wordText(BY_ID.get('argument'), chosenLanguage()).short : t('cmdTip')[s.slice(0, -2)], onclick: () => insert(s) }, s))),
        make('div', { class: 'kvx-hint prog' }, termify(t('hintLines'))),
        game.exec
          ? make('pre', { class: 'kvx-code' }, game.code.split('\n').map((line, i) => make('div', { class: `kvx-ln ${i === highlight ? 'on' : ''}` }, make('span', {}, String(i + 1)), line || ' ')))
          : make('textarea', { class: 'kvx-text', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': t('programAria'), placeholder: t('codePlaceholder'), readOnly: !edit, oninput: (e) => ((game.code = e.target.value), game.dismissTurn(), updatePath()) }),
      ];
    } else {
      const current = game.exec && game.busy ? game.exec.lineOf[game.exec.i] : -1;
      const progList = make('ol', { class: 'kvx-program' },
        game.program.length
          ? game.program.map((c, i) => make('li', { class: `${i === current ? 'running' : ''} ${arriving.has(i) ? 'kvx-arriving' : ''}` }, game.chip(c, 'program', i)))
          : make('li', { class: 'kvx-empty' },
            make('span', {}, mission.mode === 'order' ? t('emptyOrder') : t('emptyBuild')),
            // Said where the player is looking when they start: the keyboard works too.
            hasKeyboard() && make('span', { class: 'kvx-empty-keys' }, t('keysBefore'), ' ', make('kbd', {}, '↑'), make('kbd', {}, '←'), make('kbd', {}, '→'), ' ', t('keysAfter'))));
      game.dropZone(progList, 'program');
      if (mission.mode === 'order') {
        const poolList = make('ol', { class: 'kvx-program kvx-pool' },
          game.pool.length ? game.pool.map((c, i) => make('li', {}, game.chip(c, 'pool', i))) : make('li', { class: 'kvx-empty' }, t('allPlaced')));
        game.dropZone(poolList, 'pool');
        body = [make('div', { class: 'kvx-hint cmd' }, termify(t('hintMixed'))), poolList, make('div', { class: 'kvx-hint prog' }, termify(t('hintReorder'))), progList];
      } else {
        body = [
          make('div', { class: 'kvx-hint cmd' }, termify(t('hintTapDrag'))),
          make('div', { class: 'kvx-palette' }, Object.keys(CMD).map((c) => game.chip(c, 'palette'))),
          make('div', { class: 'kvx-hint prog' }, termify(t('hintCount', game.program.length))),
          progList,
          make('div', { class: 'kvx-mini' },
            make('button', { class: 'kvx-btn small', type: 'button', disabled: !edit || !game.program.length, onclick: () => undoCommand() }, t('undo')),
            make('button', { class: 'kvx-btn small', type: 'button', disabled: !edit || !game.program.length, onclick: () => ((game.program = []), sfx.remove(), renderControls()) }, t('clear'))),
        ];
      }
    }
    showInside(controls, body);
    const ta = controls.querySelector('textarea');
    if (ta) ta.value = game.code;
    controls.classList.toggle('locked', !edit);

    // Run row
    const blocked = mission.mode === 'order' && game.pool.length > 0;
    runBtn.disabled = game.busy || game.won || blocked;
    stepBtn.hidden = Boolean(mission.delay);
    stepBtn.disabled = game.busy || game.won || blocked;
    resetBtn.disabled = game.busy;
    showInside(runBtn, makeIcon('play'), mission.delay ? t('transmit') : game.exec ? t('continue') : t('run'));

    // Pulse what to do next.
    const empty = mission.mode === 'code' ? !game.code.trim() : game.program.length === 0;
    if (!empty || game.exec) game.played = true;
    howBtn.classList.toggle('guide', game.mi === 0 && !game.played);
    controls.querySelector('.kvx-palette, .kvx-pool')?.classList.toggle('guide', edit && empty && mission.mode !== 'code' && (game.played || game.mi > 0));
    runBtn.classList.toggle('guide', edit && !empty && !blocked);

    // The on-screen pad and action buttons mirror the panel's controls.
    for (const [cmd, b] of Object.entries(padKeys)) b.disabled = !edit || (mission.mode === 'order' && !game.pool.includes(cmd));
    padUndo.hidden = mission.mode === 'code';
    padUndo.disabled = !edit || !game.program.length;
    runFab.disabled = runBtn.disabled;
    tip(runFab, t('runFab', mission.delay));
    runFab.classList.toggle('guide', runBtn.classList.contains('guide'));
    stepFab.hidden = stepBtn.hidden;
    stepFab.disabled = stepBtn.disabled;
    resetFab.disabled = resetBtn.disabled;
    resetBtn.classList.toggle('guide', game.won && !game.busy);
    game.renderTabs();

  }

  /** Add a command from the arrow pad or the keyboard, whatever kind of editor this mission uses. */
  function addCommand(cmd, from) {
    if (!canEdit()) return;
    const mode = m().mode;
    if (mode === 'code') return insert(`${cmd}()`, from);
    if (mode === 'order') {
      const i = game.pool.indexOf(cmd);
      if (i >= 0) game.clickChip('pool', i, cmd, from);
      return;
    }
    game.clickChip('palette', 0, cmd, from);
  }

  /** Take the last command off the program (back into the mixed-up pile in mission 2). */
  function undoCommand() {
    if (!canEdit() || !game.program.length || m().mode === 'code') return;
    game.clickChip('program', game.program.length - 1, game.program[game.program.length - 1]);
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
    game.code = ta.value;
    sfx.add();
    renderControls();
    const fresh = controls.querySelector('textarea');
    fresh?.focus();
    fresh?.setSelectionRange(caret, caret);
    if (fromRect) flights.fly(fromRect, fresh, { look, leave: true }); // the line glides into the editor
  }

  Object.assign(game, { updatePath, togglePath, renderControls, addCommand, undoCommand, insert });
}
