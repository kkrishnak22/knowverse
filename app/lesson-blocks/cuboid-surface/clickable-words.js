// Makes the words for the parts of a box (face, corner, edge) clickable in a sentence of the lab:
// each one gets a dotted underline, so the student can see it can be pressed, and pressing it
// lights up every part of that kind on the box. Hovering shows what the word means.

import { make } from '../../shared/page-pieces.js';

const PART_WORDS = /\b(faces?|corners?|edges?)\b/gi;
const KIND_OF = (word) => ({ face: 'faces', corner: 'corners', edge: 'edges' })[word.toLowerCase().replace(/s$/, '')];

/**
 * The sentence as pieces for make(): plain words, and a dotted-underlined button for each part word.
 * `showMe(kind)` runs when one is pressed ('faces', 'corners' or 'edges'); `meaningOf(kind)` is its hover text.
 */
export function withClickableWords(sentence, { showMe, meaningOf }) {
  const pieces = [];
  let from = 0;
  for (const found of sentence.matchAll(PART_WORDS)) {
    const kind = KIND_OF(found[0]);
    pieces.push(sentence.slice(from, found.index));
    pieces.push(make('button', { type: 'button', class: 'kvc-term', title: meaningOf(kind), onclick: () => showMe(kind) }, found[0]));
    from = found.index + found[0].length;
  }
  pieces.push(sentence.slice(from));
  return pieces.filter((piece) => piece !== '');
}
