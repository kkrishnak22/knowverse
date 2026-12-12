// The basics every film's drawing is made of: a piece (a <g id> whose resting place is written on it
// as data-x / data-y, data-s, data-r, data-o, see film-painter.js), words, and "random" numbers that
// are the same on every visit. Each film's own drawing kit builds its people and places from these.

export const piece = (id, x, y, inner, more = '') => `<g id="${id}" data-x="${x}" data-y="${y}" ${more}>${inner}</g>`;
export const HIDDEN = 'data-o="0"';
export const TINY = 'data-s="0" data-o="0"';
export const words = (x, y, text, size = 14, fill = '#e8eaf6', more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" font-weight="700" ${more}>${text}</text>`;

/** The same "random" numbers every time, so the drawing never changes between visits. */
export function makeRandom(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}
