// Turning the box by hand: the arrow keys turn it a little (Home turns it back to the book's
// view), and the pointer either drags the box round or taps a face, edge or corner. Used by
// cuboid-surface.js.

import { findAround, detailOf, whenThisHappens, whenKeyPressed } from '../../shared/browser-words.js';
import { whenPointed } from '../../shared/screen-words.js';

const TURN_PER_KEY = 0.15;
const A_DRAG_NOT_A_TAP = 6; // pixels the pointer must move before a press counts as turning the box

/** The arrow keys turn the box a little; Home turns it back to the book's view. */
export function listenForTurningKeys(picture, { turnBy, turnToTheBooksView }) {
  const TURNS = { ArrowLeft: [-TURN_PER_KEY, 0], ArrowRight: [TURN_PER_KEY, 0], ArrowUp: [0, -TURN_PER_KEY], ArrowDown: [0, TURN_PER_KEY] };
  return whenKeyPressed((key) => {
    if (key.name === 'Home') return (key.stopTheUsualAction(), turnToTheBooksView());
    if (!TURNS[key.name]) return;
    key.stopTheUsualAction();
    turnBy(...TURNS[key.name]);
  }, { on: picture });
}

/**
 * Tell a drag (turn or slide the box) from a tap (on a face, edge or corner of the picture).
 * A drag can start anywhere in the space round the box, not only on the box, so the student can
 * grab the empty space and roll the box right over to look underneath. The piece under the finger
 * is noted when it goes down, because once the space follows the pointer, the browser reports
 * every lift as happening on the space itself. A press on the "Task done" note is left alone.
 */
export function followThePointer(space, { dragBy, dragEnded, tapped }) {
  let pressedOn = '';
  let pressedOnTheNote = false;
  let last = null;
  let travelled = 0;
  const stopNotingThePiece = whenThisHappens('pointerdown', (press) => {
    pressedOnTheNote = Boolean(findAround(press.target, '.kvc-task-done'));
    pressedOn = detailOf(findAround(press.target, '[data-piece]') || space, 'piece') || '';
  }, { on: space });
  const stopFollowing = whenPointed(space, {
    press: (point) => { last = pressedOnTheNote ? null : point; travelled = 0; },
    move: (point) => {
      if (!last) return;
      travelled += Math.hypot(point.x - last.x, point.y - last.y);
      if (travelled > A_DRAG_NOT_A_TAP) dragBy(point.x - last.x, point.y - last.y);
      last = point;
    },
    lift: () => {
      if (!last) return;
      const wasATap = travelled <= A_DRAG_NOT_A_TAP;
      last = null;
      if (!wasATap) return dragEnded();
      const [pieceKind, name] = pressedOn.split(':');
      if (name) tapped(pieceKind, name);
    },
  });
  return () => { stopNotingThePiece(); stopFollowing(); };
}
