// The floor the cuboid stands on: a square of grid lines on the ground under the box, drawn in 3D
// with the same turn and tilt as the box. Dragging then turns the whole space, floor and box
// together, the way a 3D app orbits a scene; roll it over and the student looks up through the
// floor at the bottom face. Lines fade out towards the edge of the floor so it has no hard border.

import { makeDrawingPiece } from '../../shared/page-pieces.js';

const LINES_EACH_WAY = 14; // about this many lines across, whatever the box's size
const NICE_STEPS = [1, 2, 5, 10]; // cm between lines: a whole number a student can count

/** The gap between lines: the smallest nice step that keeps the floor to about LINES_EACH_WAY lines. */
export function floorStep(span) {
  return NICE_STEPS.find((step) => span / step <= LINES_EACH_WAY) || NICE_STEPS[NICE_STEPS.length - 1];
}

/**
 * The floor's lines for a box of `size` ({ l, b, h }, y up, the box from 0 to l and 0 to b on the
 * ground): each line is [from, to, share], share being how far from the middle it is (0 to 1).
 */
export function floorLines({ l, b }) {
  const half = Math.ceil(Math.max(l, b) * 0.9 + 2);
  const step = floorStep(half * 2);
  const middle = [l / 2, b / 2];
  const reach = Math.ceil(half / step) * step;
  const lines = [];
  for (let along = -reach; along <= reach; along += step) {
    const share = Math.abs(along) / reach;
    lines.push([[middle[0] + along, 0, middle[1] - reach], [middle[0] + along, 0, middle[1] + reach], share]);
    lines.push([[middle[0] - reach, 0, middle[1] + along], [middle[0] + reach, 0, middle[1] + along], share]);
  }
  return lines;
}

/** Draw the floor with `placeIt` (3D point → place in the picture). Seen from below, it is fainter. */
export function drawTheFloor(placeIt, size, view) {
  const isSeenFromBelow = view.tilt < 0;
  return makeDrawingPiece('g', { class: `kvc-floor ${isSeenFromBelow ? 'is-seen-from-below' : ''}`, 'aria-hidden': 'true' },
    floorLines(size).map(([from, to, share]) => {
      const [start, end] = [placeIt(from), placeIt(to)];
      return makeDrawingPiece('line', { x1: start.x, y1: start.y, x2: end.x, y2: end.y, style: `--fade:${(1 - share * share).toFixed(2)}` });
    }));
}
