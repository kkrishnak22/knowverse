// Shot 7 of part 1 (45 to 51 s), "Everyone in the office uses ServiceNow for their own work. Tap any
// screen to see what that person is doing.": the camera comes back to the whole office, each screen
// pulses once in turn, then the screens that can be opened glow warm (three slow breaths, then
// steady, so the picture goes still) and the film waits there (film-look-closer.js). The glows go
// out as the film carries on.

import { later, show, hide, whip, stagger } from '../../film-cue-makers.js';
import { typing, steam, THE_WHOLE_OFFICE } from './scenes-office-life.js';

const LEFT_TO_RIGHT = ['c1', 'c6', 'c2', 'c3', 'c7', 'c4'];
export const SCREENS_TO_OPEN = ['c1', 'c2', 'c3', 'c6', 'p', 'c7', 'c4'];   // more join as their look-closer moments are made

/** A warm glow that breathes three times and then stays, starting at `at`. The breaths end before the
 * film stops to wait: while it waits, its clock (and so the glow) stands still. */
function breathing(at, piece) {
  return [0, 1, 2].flatMap((breath) => [show(later(at, breath * .7), piece, .35, 1), show(later(at, breath * .7 + .35), piece, .35, .45)])
    .concat([show(later(at, 2.1), piece, .3, .85)]);
}

export const THE_OFFICE_WAITS = [
  whip('Everyone-0.15', ...THE_WHOLE_OFFICE, .7),
  hide('Everyone+0.8', 'c3-other', .35),   // the last one leaves the spreadsheet: now every screen is ServiceNow
  stagger('own-0.2', LEFT_TO_RIGHT, .1, (at, id) => [show(at, `${id}-glow`, .1), hide(later(at, .25), `${id}-glow`, .5)]),
  typing('c1', 45.3, 47.6, 4), steam('c2', 45.3, 47.8), typing('p', 45.5, 47.4, 5),
  // All seven start close together, so every glow has finished breathing by the time the film waits, in both
  // languages; a later breath would switch a glow back on after it was put out below.
  stagger('Tap-0.2', SCREENS_TO_OPEN, .06, (at, id) => breathing(at, `${id}-hint`)),
  ['doing+0.5', 'wait', { spots: 'office' }],
  SCREENS_TO_OPEN.map((id) => hide('nobody+0.2', `${id}-hint`, .3)),
];
