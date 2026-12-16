// The shortest way to turn the box so a part still hidden at the back comes round to the front.
// It turns the box a little at a time in each of the four ways a drag can go (right, left, up,
// down), without drawing, and stops at the first turn that shows one of the wanted parts; the
// way that needed the smallest turn wins. The view it gives back turns a little past that point,
// so the part is clearly in sight, not just its edge.

import { facesTurnedAway } from './box-camera.js';
import { FACES, EDGES, CORNER_LETTERS } from './box-shape.js';

const STEP = 0.05; // how far each try turns, in radians (about 3 degrees)
const LONGEST_TURN = Math.PI; // half a turn shows every side
const NEARLY_STRAIGHT_UP = 1.45; // the box is never tipped past this
const A_LITTLE_PAST = 0.35; // radians turned past the first glimpse
const WAYS = [
  { way: 'right', turn: 1, tilt: 0 },
  { way: 'left', turn: -1, tilt: 0 },
  { way: 'up', turn: 0, tilt: -1 },
  { way: 'down', turn: 0, tilt: 1 },
];

/** The faces, edges and corners that face the viewer when the faces in `away` are turned away. */
export function partsInSight(away) {
  const seen = (faceIds) => faceIds.some((id) => !away.has(id));
  return {
    faces: FACES.filter((face) => !away.has(face.id)).map((face) => face.id),
    edges: EDGES.filter((edge) => seen(edge.faces)).map((edge) => edge.name),
    corners: CORNER_LETTERS.filter((letter) => seen(FACES.filter((face) => face.corners.includes(letter)).map((face) => face.id))),
  };
}

const viewAfter = (view, { turn, tilt }, by) => ({ turn: view.turn + turn * by, tilt: view.tilt + tilt * by });
const isTooSteep = (view) => Math.abs(view.tilt) > NEARLY_STRAIGHT_UP;

/** How far to turn this way before one of `wanted` (names of `kind`) is in sight; nothing if it never is. */
export function turnNeededThisWay(box, kind, wanted, way, step = STEP) {
  for (let by = step; by <= LONGEST_TURN; by += step) {
    const view = viewAfter(box.view, way, by);
    if (isTooSteep(view)) return null;
    const inSight = partsInSight(facesTurnedAway({ ...box, view }))[kind];
    if (wanted.some((name) => inSight.includes(name))) return by;
  }
  return null;
}

/**
 * The shortest turn that brings one of `wanted` round to the front. Gives back
 * { way: 'right' | 'left' | 'up' | 'down', by, view } (view: where to turn the box to), or nothing.
 */
export function shortestTurnToSee(box, kind, wanted) {
  let best = null;
  for (const way of WAYS) {
    const by = turnNeededThisWay(box, kind, wanted, way);
    if (by !== null && (!best || by < best.by)) best = { way: way.way, by, along: way };
  }
  if (!best) return null;
  const past = viewAfter(box.view, best.along, best.by + A_LITTLE_PAST);
  const view = isTooSteep(past) ? viewAfter(box.view, best.along, best.by + STEP) : past;
  return { way: best.way, by: best.by, view };
}

export { WAYS as WAYS_TO_TURN };
