// A part of the cuboid block's words that folds open and shut when its heading is pressed, so a
// long step (the formula, the predict question, the real boxes) shows only what the student is
// working on. It slides open and shut rather than snapping, and remembers how it was left.

import { make, makeIcon } from '../../shared/page-pieces.js';
import { switchLook, setSetting } from '../../shared/browser-words.js';
import { readRememberedChoices, rememberChoices } from '../../shared/saved-in-this-browser.js';

const REMEMBERED_AS = 'cuboidFoldedSections';

/**
 * Make a folding section with this heading and these pieces inside.
 * `rememberAs` names it for this browser; `startsOpen` is used until the student chooses.
 * Gives back the section and `openIt(yes)`.
 */
export function makeAFoldingSection({ heading, inside, rememberAs, startsOpen = true }) {
  const remembered = readRememberedChoices()[REMEMBERED_AS] || {};
  let isOpen = remembered[rememberAs] ?? startsOpen;

  const head = make('button', { type: 'button', class: 'kvc-fold-head', onclick: () => openIt(!isOpen, { byTheStudent: true }) },
    makeIcon('chevron', 'kvc-fold-arrow'), make('span', {}, heading));
  const body = make('div', { class: 'kvc-fold-body' }, make('div', { class: 'kvc-fold-inner' }, inside));
  const section = make('section', { class: 'kvc-fold' }, head, body);

  function openIt(yes, { byTheStudent = false } = {}) {
    isOpen = yes;
    switchLook(section, 'is-open', isOpen);
    setSetting(head, 'aria-expanded', String(isOpen));
    if (byTheStudent) rememberChoices({ [REMEMBERED_AS]: { ...(readRememberedChoices()[REMEMBERED_AS] || {}), [rememberAs]: isOpen } });
  }

  openIt(isOpen);
  return { section, openIt };
}
