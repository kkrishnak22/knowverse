// The 1 cm squares drawn on a face of the cuboid, so a student can count them and see why the
// top of a 5 cm by 3 cm box has 5 × 3 = 15 squares. The lines run between the face's corners
// as they sit in the picture, so the squares turn and open with the box.

import { makeDrawingPiece } from '../../shared/page-pieces.js';

const TOO_MANY_TO_DRAW = 24; // past this many squares along a side the lines blur into a grey patch

/** A point this share of the way from one place to another. */
const partWay = (from, to, share) => ({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share });

/** One line across the face, from a point on one side to the matching point on the side opposite. */
function lineAcross(fromSide, toSide, share, look) {
  const start = partWay(fromSide[0], fromSide[1], share);
  const end = partWay(toSide[0], toSide[1], share);
  return makeDrawingPiece('line', { x1: start.x, y1: start.y, x2: end.x, y2: end.y, class: look });
}

/**
 * The square lines on one face. The face's first side (corner 0 to corner 1) is size[sides[0]]
 * cm long and its second side (corner 1 to corner 2) is size[sides[1]] cm long.
 * Sizes that are not whole numbers (while the box is changing size) get no lines.
 */
export function drawTheSquaresOn(face, size) {
  const [alongFirst, alongSecond] = face.sides.map((letter) => size[letter]);
  const wholeNumbers = Number.isInteger(alongFirst) && Number.isInteger(alongSecond);
  if (!wholeNumbers || alongFirst > TOO_MANY_TO_DRAW || alongSecond > TOO_MANY_TO_DRAW) return [];
  const [p0, p1, p2, p3] = face.places;
  const look = `kvc-square-line ${face.isBehind ? 'is-behind' : ''}`;
  const lines = [];
  for (let step = 1; step < alongFirst; step += 1) lines.push(lineAcross([p0, p1], [p3, p2], step / alongFirst, look));
  for (let step = 1; step < alongSecond; step += 1) lines.push(lineAcross([p1, p2], [p0, p3], step / alongSecond, look));
  return lines;
}

/** How many 1 cm squares cover this face. */
export const squaresOn = (face, size) => face.sides.reduce((product, letter) => product * size[letter], 1);
