// Where things are on the "Instructions" film set, and the shape of its ground. Plot units
// (1 unit ≈ 1.7 m), +z towards the audience. The story runs left to right: the hangar
// (x -12.5 … -3.5) → out of its big door → forward() along z = 0 to the turn at (5, 0) → left() →
// forward() through the rock arch and up to the flag on the crater rim. Mars from space hangs far
// above everything, out of the camera's reach from the ground.

import { smoothStep } from '../../../shared/number-helpers.js';

export const PLACES = {
  park: [-6.6, 0], // the rover sleeps here, facing +x (the big door)
  bigDoor: -3.5, // x of the big door
  sideDoor: [-11, -3], // the small door in the back wall
  printer: [-9, -3], // on the back wall
  turn: [5, 0], // where left() happens
  arch: [5, -3.4],
  rim: [5, -10.6], // where the rover stops, on the crater rim
  flag: [6.1, -11.1],
  crater: [5, -17, 6], // centre x, z and rim radius
  space: [0, 500, 0], // where Mars is seen from (far above the set)
  planet: [9, 466, -125, 22], // centre and radius
};

/** The track the rover leaves, one leg per instruction (start → end on the ground). */
export const ROVER_TRACKS = [
  [PLACES.park, PLACES.turn],
  [PLACES.turn, PLACES.turn], // left(): turning on the spot leaves no track
  [PLACES.turn, PLACES.rim],
];

/** How far a point is from the straight line between two points. */
export function distanceFromTheLine(x, z, [fromX, fromZ], [toX, toZ]) {
  const [acrossX, acrossZ] = [toX - fromX, toZ - fromZ];
  const share = Math.max(0, Math.min(1, ((x - fromX) * acrossX + (z - fromZ) * acrossZ) / (acrossX * acrossX + acrossZ * acrossZ || 1)));
  return Math.hypot(x - fromX - acrossX * share, z - fromZ - acrossZ * share);
}

/** How far a point is from the rover's road (0 inside the hangar). */
export function distanceFromTheRoad(x, z, { from = [-3.5, 0], hangarRoom = [4.8, 3.4] } = {}) {
  const outsideTheHangar = Math.max(Math.abs(x + 8) - hangarRoom[0], Math.abs(z) - hangarRoom[1], 0);
  return Math.min(outsideTheHangar, distanceFromTheLine(x, z, from, PLACES.turn), distanceFromTheLine(x, z, PLACES.turn, PLACES.rim));
}

/** The ground's height at (x, z): wild dunes, flattened along the rover's road and under the hangar, and the crater. */
export function heightOfTheGround(x, z) {
  const wild = smoothStep(1.4, 6.5, distanceFromTheRoad(x, z));
  const far = smoothStep(12, 70, Math.hypot(x, z + 6));
  const dunes = (Math.sin(x * 0.23 + Math.sin(z * 0.11) * 1.7) * 0.9 + Math.sin(z * 0.31 - x * 0.07) * 0.55 + Math.sin((x + z) * 0.6) * 0.12) * (0.45 + far * 2.2);
  const fromTheCrater = Math.hypot(x - PLACES.crater[0], z - PLACES.crater[1]);
  const rim = 1.7 * Math.exp(-(((fromTheCrater - PLACES.crater[2]) / 2.6) ** 2));
  const bowl = -2.6 * (1 - smoothStep(0, PLACES.crater[2], fromTheCrater));
  return dunes * wild + rim + bowl;
}
