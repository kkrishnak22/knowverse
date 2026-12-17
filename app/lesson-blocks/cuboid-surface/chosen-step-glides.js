// The highlight behind the chosen task in Box Lab's top bar (1 · Count … 6 · Compare). It is one pill
// that glides from the old task to the new one, the way a phone's tab bar moves, instead of one
// button going dark while another lights up. On a phone, where the row of tasks scrolls sideways,
// the row slides the chosen task into the middle. The glide is a CSS transition on the pill
// (lab-lesson.css); a first placement or a new size jumps there without one.

import { make } from '../../shared/page-pieces.js';
import { addLook, switchLook, setLookSetting, putInside, scrollAcrossTo } from '../../shared/browser-words.js';
import { whereOnScreen, howFarScrolled, whenTheSizeChanges, visibleWidthOf } from '../../shared/screen-words.js';

/** Add the gliding pill to the `row` of task `buttons`. Gives back { moveTo(place), stop }. */
export function makeTheChosenStepGlide(row, buttons) {
  const pill = make('span', { class: 'kvc-step-pill', 'aria-hidden': 'true' });
  putInside(row, pill);
  addLook(row, 'has-a-gliding-pill');
  let chosen = -1;

  /** Where the chosen button sits inside the row, counting what the row has scrolled. */
  function whereTheChosenOneIs() {
    const rowPlace = whereOnScreen(row);
    const buttonPlace = whereOnScreen(buttons[chosen]);
    return { left: buttonPlace.left - rowPlace.left + howFarScrolled(row).left, width: buttonPlace.width };
  }

  /** Put the pill under the chosen button; `glide` false puts it there at once. */
  function placeThePill(glide) {
    if (chosen < 0) return;
    const { left, width } = whereTheChosenOneIs();
    switchLook(pill, 'jumps', !glide);
    setLookSetting(pill, '--left', `${left}px`);
    setLookSetting(pill, '--width', `${width}px`);
    whereOnScreen(pill); // the browser takes the new place now, so turning the glide back on does not move it
    switchLook(pill, 'jumps', false);
  }

  const stopWatching = whenTheSizeChanges(row, () => placeThePill(false));

  return {
    moveTo(place) {
      const isTheFirst = chosen < 0;
      chosen = place;
      placeThePill(!isTheFirst);
      switchLook(pill, 'is-placed', true);
      const { left, width } = whereTheChosenOneIs();
      scrollAcrossTo(row, left + width / 2 - visibleWidthOf(row) / 2);
    },
    stop: stopWatching,
  };
}
