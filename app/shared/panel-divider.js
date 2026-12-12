// A line on the edge of a side panel that can be dragged to make the panel wider or narrower,
// with the room next to it giving or taking the difference. Focus it and press ← → to move it by
// a step; double-click puts the panel back to its usual width. The width is remembered in this
// browser. Used by the film player (sentences | picture) and the notes page (tree | note | side panel).
//
// The width goes into a look setting (a CSS variable) on `page`; the page's own CSS reads it and
// places the line. While a line is held, `page` has the look `resizing-panels`.

import { make } from './page-pieces.js';
import { switchLook, setLookSetting, whenKeyPressed } from './browser-words.js';
import { whenPointed, sizeOf } from './screen-words.js';
import { readRememberedChoices, rememberChoices } from './saved-in-this-browser.js';

const KEY_STEP = 32; // pixels

/**
 * A line for `panel`, which sits on the `side` ('left' or 'right') of the line. Its width goes into
 * `lookSetting` on `page`, between `narrowest` and `widest()` pixels, and is remembered as
 * `rememberAs`. `look` is an extra class for placing the line. Gives back { piece, stop }.
 */
export function makeAPanelDivider({ page, panel, side, lookSetting, narrowest, widest, rememberAs, label, look = '' }) {
  function makeThePanelThisWide(pixels) {
    const width = Math.round(Math.max(narrowest, Math.min(widest(), pixels)));
    setLookSetting(page, lookSetting, `${width}px`);
    return width;
  }
  const growBy = (pixels) => rememberChoices({ [rememberAs]: makeThePanelThisWide(sizeOf(panel).width + (side === 'left' ? pixels : -pixels)) });
  const putItBack = () => {
    setLookSetting(page, lookSetting, '');
    rememberChoices({ [rememberAs]: null });
  };
  const remembered = readRememberedChoices()[rememberAs];
  if (remembered) setLookSetting(page, lookSetting, `${Math.round(Math.max(narrowest, remembered))}px`);

  const piece = make('div', { class: `panel-divider ${look}`, role: 'separator', 'aria-orientation': 'vertical', 'aria-label': label, title: label, tabindex: '0', ondblclick: putItBack });
  let holding = false;
  const hold = (yes) => {
    holding = yes;
    switchLook(page, 'resizing-panels', yes);
  };
  const stopFollowing = whenPointed(piece, {
    press: () => hold(true),
    move: (point) => holding && growBy(point.x),
    lift: () => hold(false),
  });
  const stopListening = whenKeyPressed((key) => {
    if (key.name !== 'ArrowLeft' && key.name !== 'ArrowRight') return;
    key.stopTheUsualAction();
    growBy(key.name === 'ArrowLeft' ? -KEY_STEP : KEY_STEP);
  }, { on: piece });
  return { piece, stop: () => [stopFollowing, stopListening].forEach((stop) => stop()) };
}
