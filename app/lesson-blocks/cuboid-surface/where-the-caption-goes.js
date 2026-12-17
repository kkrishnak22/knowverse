// Where the lesson's caption goes, so the student reads the words right beside what the voice lights
// up and never has to look two places at once. Plain arithmetic on screen rectangles, no page
// pieces, so it can be tested:
//   - a part of the box is lit: the caption docks just outside the box, on the side nearest that part
//     (the top face: above the box; the right face: to its right), lined up with the part;
//   - a button is ringed: the caption sits beside the button, on the side that faces the free room;
//   - it never covers the box, the lit button, or the words and buttons under the box (`avoid`);
//   - when nothing fits, there is no answer and the caption stays in its usual place over the box.
// A rectangle is { left, top, right, bottom }; a size is { width, height }.

const GAP = 12; // pixels between the caption and what it talks about
const SIDES = ['above', 'below', 'right', 'left'];

const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const middleOf = (rect) => ({ x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 });
const keepBetween = (value, least, most) => Math.min(Math.max(value, least), Math.max(least, most));
const rectangle = (left, top, { width, height }) => ({ left, top, right: left + width, bottom: top + height });

/** Join rectangles into the one rectangle round them all. */
export function rectangleRound(rects) {
  const real = rects.filter(Boolean);
  if (!real.length) return null;
  return {
    left: Math.min(...real.map((rect) => rect.left)), top: Math.min(...real.map((rect) => rect.top)),
    right: Math.max(...real.map((rect) => rect.right)), bottom: Math.max(...real.map((rect) => rect.bottom)),
  };
}

/** The caption put on one side of `next` (the box or a button), lined up with `along` and kept inside the room. */
function placeOnASide(side, { next, along, caption, room }) {
  if (side === 'above' || side === 'below') {
    const left = keepBetween(along.x - caption.width / 2, room.left + GAP, room.right - GAP - caption.width);
    return rectangle(left, side === 'above' ? next.top - GAP - caption.height : next.bottom + GAP, caption);
  }
  const top = keepBetween(along.y - caption.height / 2, room.top + GAP, room.bottom - GAP - caption.height);
  return rectangle(side === 'left' ? next.left - GAP - caption.width : next.right + GAP, top, caption);
}

/** Slide the caption on, the way its side points, past anything it would cover (the words under the box, say). */
function slidePast(place, side, avoid, caption) {
  let moved = place;
  for (const thing of avoid) {
    if (!overlaps(moved, thing)) continue;
    if (side === 'above') moved = rectangle(moved.left, thing.top - GAP - caption.height, caption);
    if (side === 'below') moved = rectangle(moved.left, thing.bottom + GAP, caption);
    if (side === 'right') moved = rectangle(thing.right + GAP, moved.top, caption);
    if (side === 'left') moved = rectangle(thing.left - GAP - caption.width, moved.top, caption);
  }
  return moved;
}

const fitsInside = (place, room) => place.left >= room.left && place.right <= room.right && place.top >= room.top && place.bottom <= room.bottom;

/** The sides to try for a lit part: the box's edge nearest the part first. */
function sidesForAPart(point, box) {
  const distance = { above: point.y - box.top, below: box.bottom - point.y, left: point.x - box.left, right: box.right - point.x };
  return [...SIDES].sort((one, other) => distance[one] - distance[other]);
}

/** The sides to try for a button: the side facing the open room first (a rail button on the left: its right). */
function sidesForAButton(button, room) {
  const middle = middleOf(button);
  const roomMiddle = middleOf(room);
  if (button.right <= room.left) return ['right', 'below', 'above', 'left'];
  if (button.left >= room.right) return ['left', 'below', 'above', 'right'];
  if (button.bottom <= room.top) return ['below', 'right', 'left', 'above'];
  return middle.y > roomMiddle.y ? ['above', 'right', 'left', 'below'] : ['below', 'right', 'left', 'above'];
}

/**
 * Where the caption's top-left corner goes, or null to leave it in its usual place.
 * `lit` is { part: rect } for parts of the box or { button: rect } for a button; `box` the box's
 * outline on screen, `room` the box space, `caption` the caption's size, `avoid` rectangles to keep clear;
 * `firstTry` is the side it sat on a moment ago, tried first so it stays put while it still fits.
 */
export function whereTheCaptionGoes({ lit, box, room, caption, avoid = [], firstTry = null }) {
  if (!lit || !room || !caption?.width) return null;
  const isAPart = Boolean(lit.part);
  const target = lit.part || lit.button;
  const next = isAPart ? box || target : target;
  const bestSides = isAPart ? sidesForAPart(middleOf(target), next) : sidesForAButton(target, room);
  const sides = firstTry ? [firstTry, ...bestSides.filter((one) => one !== firstTry)] : bestSides;
  const keepClear = [box, target, ...avoid].filter(Boolean);
  for (const side of sides) {
    const place = slidePast(placeOnASide(side, { next, along: middleOf(target), caption, room }), side, avoid, caption);
    if (fitsInside(place, room) && !keepClear.some((thing) => overlaps(place, thing))) return { left: place.left, top: place.top, side };
  }
  return null;
}
