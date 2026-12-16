// Makes the words for the parts of a box (face, corner, edge) clickable in every sentence of the
// lab: each one gets a dotted underline, so the student can see it can be pressed, and pressing it
// pulls that part (or all of them) out of the box with a note saying what it is. In the lesson
// column hovering also shows what the word means; over the box there is no hover text, so nothing
// pops up over the play area.

import { make } from '../../shared/page-pieces.js';
import { nextPartToShow, whatToPullOut } from './parts-to-show.js';

const PART_WORDS = /\b(faces?|corners?|edges?)\b/gi;
const KIND_OF = (word) => ({ face: 'faces', corner: 'corners', edge: 'edges' })[word.toLowerCase().replace(/s$/, '')];

/**
 * The sentence as pieces for make(): plain words, and a dotted-underlined button for each part word.
 * `showMe(kind)` runs when one is pressed ('faces', 'corners' or 'edges'); `meaningOf(kind)` is its hover text, if any.
 */
export function withClickableWords(sentence, { showMe, meaningOf }) {
  const pieces = [];
  let from = 0;
  for (const found of String(sentence ?? '').matchAll(PART_WORDS)) {
    const kind = KIND_OF(found[0]);
    pieces.push(sentence.slice(from, found.index));
    pieces.push(make('button', { type: 'button', class: 'kvc-term', title: meaningOf?.(kind), onclick: () => showMe(kind) }, found[0]));
    from = found.index + found[0].length;
  }
  pieces.push(String(sentence ?? '').slice(from));
  return pieces.filter((piece) => piece !== '');
}

/**
 * One maker of dotted words for the whole lab, so a pressed word works the same everywhere.
 * Gives back `dotted(sentence)`, `dottedOverTheBox(sentence)` (no hover text), `showMe(kind)`,
 * and the "one at a time / all together" choice: `howTheyLightUp()` and `chooseHowTheyLightUp(choice)`.
 */
export function makeTheDottedWords({ t, box, pullOut }) {
  let lightsUp = 'one'; // a dotted word pulls out 'one' part at a time (less to take in) or 'all' of them
  const shownLately = { faces: new Set(), corners: new Set(), edges: new Set() };

  function showMe(which) {
    const { pieces, words } = whatToPullOut(t, which, lightsUp === 'one' ? nextPartToShow(box, which, shownLately[which]) : null);
    pullOut(pieces, words);
  }

  return {
    showMe,
    dotted: (sentence) => withClickableWords(sentence, { showMe, meaningOf: (which) => t('whatIs')[which] }),
    dottedOverTheBox: (sentence) => withClickableWords(sentence, { showMe }),
    howTheyLightUp: () => lightsUp,
    chooseHowTheyLightUp: (choice) => { lightsUp = choice; },
  };
}
