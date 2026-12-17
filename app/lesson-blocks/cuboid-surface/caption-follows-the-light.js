// The lesson's caption follows what the voice lights up: when a part of the box is lit or a button is
// ringed, the caption glides from its usual place over the box to just beside that thing
// (where-the-caption-goes.js decides where), so the words and the thing are read together. It
// moves only by a smooth slide of its own, never changes the layout, and goes home when nothing is lit.

import { addLook, removeLook, findAllOnPage, afterWaiting } from '../../shared/browser-words.js';
import { whereOnScreen, whereOnScreenWithoutItsSlide, sizeOf, moveSmoothlyTo } from '../../shared/screen-words.js';
import { whereTheCaptionGoes, rectangleRound } from './where-the-caption-goes.js';
import { spotOfAPiece } from './hand-pointer.js';
import { PICTURE_WIDTH, PICTURE_HEIGHT } from './box-drawing.js';

const FAR = 90; // pixels: a move longer than this fades out and in, so the caption never slides across the box
const FADE_TIME = 160; // milliseconds
const STAY_AFTER_THE_LIGHT = 1400; // milliseconds the caption stays put after the light goes, as the next light usually comes soon

const asAPoint = (spot) => spot && { left: spot.x, top: spot.y, right: spot.x, bottom: spot.y };

/** From the picture's own units to the screen: the picture keeps its shape and sits in the middle of its frame. */
function pictureToScreen(picture) {
  const frame = whereOnScreen(picture);
  const scale = Math.min(frame.width / PICTURE_WIDTH, frame.height / PICTURE_HEIGHT);
  const left = frame.left + (frame.width - PICTURE_WIDTH * scale) / 2;
  const top = frame.top + (frame.height - PICTURE_HEIGHT * scale) / 2;
  return (spot) => ({ x: left + spot.x * scale, y: top + spot.y * scale });
}

/** The box's outline on screen: round every face, letter and length as drawn now (also when taken apart). */
const outlineOfTheBox = (picture) => rectangleRound(findAllOnPage('.kvc-face, text', picture).map(whereOnScreen).filter((rect) => rect.width || rect.height));

/**
 * Make the caption follow. `box` is the lab's box (its drawing in `box.drawn`), `room` the box space,
 * `keepClear()` the rectangles the caption must not cover. Gives back `follow(lit)` ({ pieces } or
 * { button } or null), `keepUp()` (after the box moves or the words change) and `goHome()`.
 */
export function makeTheCaptionFollow({ caption, picture, box, room, keepClear }) {
  let lit = null;
  let side = null; // kept while the same thing stays lit, so the caption does not hop from side to side
  let shift = { x: 0, y: 0 };

  function whatIsLitOnScreen() {
    if (lit?.button) return sizeOf(lit.button).width ? { button: whereOnScreen(lit.button) } : null;
    const toScreen = pictureToScreen(picture);
    const spots = (lit?.pieces || []).map((piece) => spotOfAPiece(box.drawn, piece)).filter(Boolean);
    return spots.length ? { part: rectangleRound(spots.map((spot) => asAPoint(toScreen(spot)))) } : null;
  }

  let stopHopping = () => {};
  let stopWaitingToGoHome = () => {};

  /** A short move glides; a long one (to another side of the box) fades out, jumps and fades back in. */
  function slideTo(x, y) {
    const isFar = Math.hypot(x - shift.x, y - shift.y) > FAR;
    shift = { x, y };
    if (!isFar) return moveSmoothlyTo(caption, x, y);
    stopHopping();
    addLook(caption, 'is-hopping');
    stopHopping = afterWaiting(FADE_TIME, () => {
      addLook(caption, 'jumps');
      moveSmoothlyTo(caption, shift.x, shift.y);
      sizeOf(caption); // let the jump land before the glide comes back
      removeLook(caption, 'jumps');
      removeLook(caption, 'is-hopping');
    });
  }

  function keepUp() {
    const onScreen = lit && whatIsLitOnScreen();
    if (!onScreen) return goHome();
    addLook(caption, 'is-beside');
    const usual = whereOnScreenWithoutItsSlide(caption);
    const place = whereTheCaptionGoes({ lit: onScreen, box: outlineOfTheBox(picture), room: whereOnScreen(room), caption: sizeOf(caption), avoid: keepClear(), firstTry: side });
    if (!place) return goHome();
    side = place.side;
    slideTo(place.left - usual.left, place.top - usual.top);
  }

  function goHome() {
    removeLook(caption, 'is-beside');
    if (shift.x || shift.y) slideTo(0, 0);
  }

  return {
    follow(what) {
      stopWaitingToGoHome();
      if (!what) { // stay a moment: going home and straight back out would look like it comes from the top each time
        stopWaitingToGoHome = afterWaiting(STAY_AFTER_THE_LIGHT, () => { lit = null; goHome(); });
        return;
      }
      lit = what;
      side = null;
      keepUp();
    },
    keepUp: () => lit && keepUp(),
    goHome: () => { stopWaitingToGoHome(); lit = null; goHome(); },
  };
}
