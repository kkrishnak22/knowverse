// The small life of the office in part 1, shared by its shots: hands tapping keys, a quick press, a
// nod, tea steam, and where the camera stands to see the whole office or fill the picture with one
// person's screen.

import { later, show, hide } from '../../film-cue-makers.js';
import { makeRandom } from './game-world-kit.js';
import { OFFICE, screenOf } from './world-office.js';

/** Hands tapping keys: small quick dips of the arms at uneven moments, from `from` to `to` seconds. */
export function typing(id, from, to, seed) {
  const random = makeRandom(seed);
  const taps = [];
  for (let at = from + random() * 0.2; at < to; at += 0.14 + random() * 0.16) {
    taps.push([at, `${id}-arms`, { y: 2.5 }, 0.06, 'out'], [at + 0.07, `${id}-arms`, { y: 0 }, 0.09, 'out']);
  }
  return taps;
}

/** Cues timed in seconds from 0, moved to start on a spoken word, so they follow the voice in both languages. */
export const startingOn = (word, cues) => cues.map((cue) => (Array.isArray(cue[0]) ? startingOn(word, cue) : [later(word, cue[0]), ...cue.slice(1)]));

/** A quick press: the piece dips by `depth` and comes back (a click, a tap on a phone). */
export const press = (at, id, depth = 3) => [[at, id, { y: depth }, 0.07, 'out'], [later(at, 0.08), id, { y: 0 }, 0.12, 'out']];

/** A small nod or a talking head: the head dips and rises at each moment given. */
export const nodding = (id, moments, depth = 2) => moments.map((at) => press(at, `${id}-head`, depth));

/** Steam curls rising from a cup, one wisp after another, from `from` to `to` seconds. */
export function steam(id, from, to) {
  const cues = [];
  for (let at = from, i = 0; at < to; at += 0.28, i = (i + 1) % 3) {
    const wisp = `${id}-steam-${i}`;
    cues.push([at, wisp, { y: 12 }, 0.01, 'linear'], show(at, wisp, 0.15), [at, wisp, { y: -14 }, 0.8, 'out'], hide(later(at, 0.45), wisp, 0.35));
  }
  return cues;
}

/** The camera that fills the picture with person `id`'s screen (a sliver of its frame shows): [x, y, zoom]. */
export function fillThePictureWith(id) {
  const screen = screenOf(id);
  return [screen.x, screen.y, (540 / screen.height) * 0.88];
}
export const THE_WHOLE_OFFICE = [OFFICE.x, OFFICE.y + 30, 0.77];   // all seven people in the picture
