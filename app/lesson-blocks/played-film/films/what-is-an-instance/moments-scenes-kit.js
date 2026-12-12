// What every look-closer moment's pictures share (moments-scenes.js, moments-scenes-it.js): where the
// camera stands to look at one person's screen, the warm glow on a thing that can be opened, and
// putting out the office's glows while a moment plays.

import { later, show, hide } from '../../film-cue-makers.js';
import { screenOf } from './world-office.js';
import { SCREENS_TO_OPEN } from './scenes-part-1-office-wait.js';

/** The camera on a person's screen, a little smaller than the whole picture and higher, so the captions
 * at the bottom sit under the page instead of on it. Gives [x, y, zoom] for cam(). */
export function closeOnTheScreenOf(id) {
  const screen = screenOf(id);
  const size = (540 / screen.height) * 0.78;
  return [screen.x, screen.y + 32 / size, size];
}

/** A warm glow on `piece` that breathes three times from `at` and then stays. */
export function breathing(at, piece) {
  return [0, 1, 2].flatMap((breath) => [show(later(at, breath * .7), piece, .35, 1), show(later(at, breath * .7 + .35), piece, .35, .45)])
    .concat([show(later(at, 2.1), piece, .3, .85)]);
}

/** The glows on the office screens go out while a moment plays (coming back brings them back). */
export const hideTheOfficeHints = () => SCREENS_TO_OPEN.map((id) => hide(0, `${id}-hint`, .3));
