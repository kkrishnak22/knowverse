// The 1 cm squares drawn on a face of the cuboid, so a student can count them and see why the
// top of a 5 cm by 3 cm box has 5 × 3 = 15 squares. The lines run between the face's corners
// as they sit in the picture, so the squares turn and open with the box.

import { makeDrawingPiece } from '../../shared/page-pieces.js';
import { squaresOfAFace } from './explain-the-area.js';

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

/** A point at this share along the face's first side (u) and second side (v). */
function pointOn([p0, p1, p2, p3], u, v) {
  const mix = (key) => (1 - u) * (1 - v) * p0[key] + u * (1 - v) * p1[key] + u * v * p2[key] + (1 - u) * v * p3[key];
  return { x: mix('x'), y: mix('y') };
}

/** The squares on a face, each a tile with its count in it, grown as far as `grown[count]` (0 to 1) says. */
export function drawTheTiles(face, size, grown) {
  const { along, rows, rowRunsAlongTheFirstSide } = squaresOfAFace(face, size);
  if (!Number.isInteger(along) || !Number.isInteger(rows)) return [];
  // u runs along the face's first side, v along its second: a row runs along whichever the book names first
  const spotAt = (row, place) => (rowRunsAlongTheFirstSide ? pointOn(face.places, place / along, row / rows) : pointOn(face.places, row / rows, place / along));
  const tiles = [];
  for (let count = 0; count < Math.min(grown.length, along * rows); count += 1) {
    if (grown[count] <= 0) continue;
    const [row, place] = [Math.floor(count / along), count % along];
    const middle = spotAt(row + 0.5, place + 0.5);
    const growFromTheMiddle = (spot) => ({ x: middle.x + (spot.x - middle.x) * (0.5 + grown[count] / 2), y: middle.y + (spot.y - middle.y) * (0.5 + grown[count] / 2) });
    const corners = [[row, place], [row + 1, place], [row + 1, place + 1], [row, place + 1]].map(([down, across]) => growFromTheMiddle(spotAt(down, across)));
    tiles.push(makeDrawingPiece('polygon', { points: corners.map((spot) => `${spot.x},${spot.y}`).join(' '), class: 'kvc-area-tile', style: `opacity: ${grown[count]}` }),
      makeDrawingPiece('text', { x: middle.x, y: middle.y, class: 'kvc-area-tile-count', style: `opacity: ${grown[count]}` }, String(count + 1)));
  }
  return tiles;
}
