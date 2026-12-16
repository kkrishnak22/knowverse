// The camera of the cuboid picture: how a point of the box in space lands in the flat picture,
// turned the way the student has dragged it (with a flat lens, or a real one that makes near
// things bigger), and which faces are turned away from the camera. A part the student asked
// about can be pulled out of the box: a face slides straight out from its side, an edge slides
// away from the middle, so the student sees that one part on its own. Taken apart (take-apart.js),
// every face slides out from its side at once.
// This file only works out places; box-drawing.js draws them.

import { facesWhileOpening, whichWayItPoints, cornersOfTheBox } from './box-shape.js';

export const PICTURE_WIDTH = 560;
export const PICTURE_HEIGHT = 440;
const SPACE_AROUND = 34; // pixels kept free round the box for the letters
const CAMERA_AWAY = 4.5; // the real lens's camera stands this many box-reaches from the middle
const CLOSEST_TO_THE_CAMERA = 0.4; // nothing (a near corner of the floor) is drawn bigger than 1 / 0.4 times
const PULL_SHARE = 0.5; // how far a pulled-out part moves, as a share of the box's reach
const APART_SHARE = 0.6; // how far each face moves when the box is all the way taken apart

/** Turn a point the way the student has turned the box: round the upright line, then tipped forward. */
export function turnTowardsTheViewer([x, y, z], { turn, tilt }) {
  const sideways = [x * Math.cos(turn) + z * Math.sin(turn), y, -x * Math.sin(turn) + z * Math.cos(turn)];
  const [sx, sy, sz] = sideways;
  return [sx, sy * Math.cos(tilt) - sz * Math.sin(tilt), sy * Math.sin(tilt) + sz * Math.cos(tilt)];
}

/** The middle of all the points, and how far the farthest one is from it. */
export function middleAndReach(points) {
  const middle = [0, 1, 2].map((axis) => {
    const values = points.map((point) => point[axis]);
    return (Math.min(...values) + Math.max(...values)) / 2;
  });
  const reach = Math.max(...points.map((point) => Math.hypot(...point.map((value, axis) => value - middle[axis]))));
  return { middle, reach };
}

/** A way to place any point of the box in the picture: x and y on the screen, and how near it is. */
function makeAPlacer(allPoints, box) {
  const { middle, reach: ownReach } = middleAndReach(allPoints);
  const reach = box.sameReachAs || ownReach; // boxes compared side by side are drawn at one scale
  const zoom = ((Math.min(PICTURE_WIDTH, PICTURE_HEIGHT) / 2 - SPACE_AROUND) / reach) * (box.zoom || 1);
  const shift = box.shift || { x: 0, y: 0 }; // where the student has slid the box to
  const camera = box.hasDepth ? CAMERA_AWAY * reach : Infinity; // how far the camera stands from the middle
  const placeIt = (point) => {
    const seen = turnTowardsTheViewer(point.map((value, axis) => value - middle[axis]), box.view);
    const [x, y, nearness] = seen;
    const nearer = camera === Infinity ? 1 : camera / Math.max(camera - nearness, camera * CLOSEST_TO_THE_CAMERA);
    return { x: PICTURE_WIDTH / 2 + shift.x + x * zoom * nearer, y: PICTURE_HEIGHT / 2 + shift.y - y * zoom * nearer, nearness, seen };
  };
  Object.assign(placeIt, { camera, middle, reach: ownReach });
  return placeIt;
}

/**
 * Whether a face is turned away from the camera. With a flat lens only its direction counts; with
 * a real lens the camera stands at one spot, so a face is seen when the camera is on its outside.
 */
function facesAway(pointing, place, camera) {
  if (camera === Infinity) return pointing[2] <= 0;
  const [x, y, z] = place.seen;
  return pointing[0] * -x + pointing[1] * -y + pointing[2] * (camera - z) <= 0;
}

const average = (places, key) => places.reduce((sum, place) => sum + place[key], 0) / places.length;
const asLongAsOne = (way) => {
  const length = Math.hypot(...way) || 1;
  return way.map((value) => value / length);
};
const movedAlong = (point, way, distance) => point.map((value, axis) => value + way[axis] * distance);

/** True when this piece ('face:top', 'edge:CD') is being pulled out of the closed box. */
const isPulledOut = (box, piece) => box.opened === 0 && Boolean(box.pulledOut?.pieces.has(piece));
const pullDistance = (box, placeIt) => (box.pulledOut?.amount || 0) * PULL_SHARE * placeIt.reach;

/**
 * Every face placed in the picture, farthest first, each with its `places` and whether it is
 * turned away (`isBehind`, only for a closed box). Gives back { faces, placeIt }.
 */
export function placeTheFaces(box) {
  const isClosed = box.opened === 0;
  const opening = facesWhileOpening(box.size, box.opened);
  const apart = isClosed ? box.takenApart || 0 : 0;
  // the camera steps back as the box comes apart, so every face stays in the picture
  const placeIt = makeAPlacer(opening.flatMap((face) => face.points), { ...box, zoom: (box.zoom || 1) / (1 + apart * APART_SHARE * 1.4) });
  const faces = opening.map((face) => {
    const outwards = asLongAsOne(whichWayItPoints(face.points));
    const pulled = isPulledOut(box, `face:${face.id}`);
    const away = (pulled ? pullDistance(box, placeIt) : 0) + apart * APART_SHARE * placeIt.reach;
    const points = away ? face.points.map((point) => movedAlong(point, outwards, away)) : face.points;
    const places = points.map(placeIt);
    const pointing = turnTowardsTheViewer(outwards, box.view);
    return { ...face, places, isPulledOut: pulled, isBehind: isClosed && facesAway(pointing, places[0], placeIt.camera) };
  }).sort((one, other) => average(one.places, 'nearness') - average(other.places, 'nearness'));
  return { faces, placeIt };
}

/** Where a pulled-out edge's two ends are in the picture, or nothing when the edge is in its place. */
export function placeTheEdge(edge, box, placeIt) {
  if (!isPulledOut(box, `edge:${edge.name}`)) return null;
  const corners = cornersOfTheBox(box.size);
  const ends = edge.ends.map((letter) => corners[letter]);
  const middleOfTheEdge = [0, 1, 2].map((axis) => (ends[0][axis] + ends[1][axis]) / 2);
  const outwards = asLongAsOne(middleOfTheEdge.map((value, axis) => value - placeIt.middle[axis]));
  return ends.map((end) => placeIt(movedAlong(end, outwards, pullDistance(box, placeIt))));
}

/** The faces turned away from the camera for this box and view (worked out without drawing). */
export const facesTurnedAway = (box) => new Set(placeTheFaces(box).faces.filter((face) => face.isBehind).map((face) => face.id));
