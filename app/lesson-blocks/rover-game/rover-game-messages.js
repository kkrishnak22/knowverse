// Part of the rover game (rover-game.js): the checkpoint dock, the definition line, the speech bubble and the log.
// Every part shares one `game` object, holding the game's
// values (game.mi, game.busy …), its screen pieces and its functions.

import { make, showInside, makeIcon } from '../../shared/page-pieces.js';
import { chosenLanguage } from '../../shared/language.js';
import { MISSIONS, definition, localizeMission } from './missions.js';
import { termify, termButton, isSeen } from '../../notes/underlined-words.js';
import { BY_ID, wordText } from '../../notes/word-meanings.js';
import { WORDS, t } from './rover-game-basics.js';

/** Adds the checkpoint dock, the definition line, the speech bubble and the log to the game. */
export function addTheMessages(game) {
  const { bubble, controls, def, dock, dockBody, dockKicker, dockPill, dockTitle, dockToggle, later, log, root, teleLabel, teleSwitch, unlocked, wordsLabel, wordsList } = game;
  /** Slide the checkpoint panel up. It never blocks the game. */
  function showDock(kind, kicker, title, body, pill) {
    game.dockKind = kind;
    dock.classList.toggle('turn', kind === 'turn'); // the smaller "Your turn" panel
    dockKicker.textContent = kicker;
    dockTitle.textContent = title;
    showInside(dockBody, body);
    setPill(pill);
    setDockOpen(true);
  }

  function setPill(text) {
    game.dockPillText = text;
    showInside(dockPill, makeIcon('chevron'), text);
  }

  /** Open the panel, or fold it to the pill (when there is something to come back to). */
  function setDockOpen(open) {
    dock.classList.toggle('open', open && Boolean(game.dockKind));
    root.classList.toggle('dock-min', !open && Boolean(game.dockKind));
    dockToggle.setAttribute('aria-expanded', String(open));
  }

  function hideDock() {
    game.dockKind = null;
    dock.classList.remove('open');
    root.classList.remove('dock-min');
    later(() => !game.dockKind && showInside(dockBody), 500); // empty it once the slide-out has finished
  }

  function renderDefinition(fresh = -1) {
    const scope = new Set();
    showInside(def, definition(chosenLanguage()).map((part) => (typeof part === 'string' ? termify(part, scope)
      : make('span', { class: `kvx-slot ${unlocked.has(part) ? 'open' : ''} ${fresh === part ? 'fresh' : ''}`, title: unlocked.has(part) ? '' : t('slotTitle', part + 1) }, localizeMission(MISSIONS[part], chosenLanguage()).part))));
  }

  function say(text, kind = '') {
    bubble.textContent = text;
    bubble.className = `kvx-bubble show ${kind}`;
    clearTimeout(game.bubbleTimer);
    game.bubbleTimer = setTimeout(() => bubble.classList.remove('show'), 2600);
  }

  function clearLog() {
    showInside(log);
    game.logScope = new Set();
  }

  /** The right-hand panel shows telemetry, or the list of words this game explains. */
  function showTele(mode) {
    game.teleMode = mode;
    const words = mode === 'words';
    log.hidden = words;
    teleLabel.hidden = words;
    wordsList.hidden = !words;
    wordsLabel.hidden = !words;
    const known = WORDS.filter(isSeen).length;
    showInside(teleSwitch, ...(words ? [makeIcon('chevronLeft'), t('telemetry')] : [makeIcon('book'), t('words'), make('small', {}, `${known}/${WORDS.length}`)]));
    teleSwitch.title = words ? t('teleTitle') : t('wordsTitle');
    if (words) {
      showInside(wordsList, WORDS.map((id) => make('li', { class: isSeen(id) ? 'seen' : '' },
        termButton(id), make('span', {}, wordText(BY_ID.get(id), chosenLanguage()).short), isSeen(id) && makeIcon('check'))));
    }
  }

  /** A short note right under the program (shaking it), until the player changes the program. */
  function hintProgram(text) {
    const target = controls.querySelector('.kvx-program:not(.kvx-pool), .kvx-text');
    if (!target) return say(text, 'bad');
    controls.querySelector('.kvx-inline-hint')?.remove();
    target.after(make('p', { class: 'kvx-inline-hint', role: 'alert' }, makeIcon('info'), make('span', {}, termify(text))));
    target.classList.remove('shake');
    void target.offsetWidth;
    target.classList.add('shake');
    target.scrollIntoView({ block: 'nearest' });
  }

  function addLog(text, kind = '') {
    log.append(make('div', { class: kind }, termify(text, game.logScope)));
    log.scrollTop = log.scrollHeight;
  }

  Object.assign(game, { showDock, setPill, setDockOpen, hideDock, renderDefinition, say, clearLog, showTele, hintProgram, addLog });
}
