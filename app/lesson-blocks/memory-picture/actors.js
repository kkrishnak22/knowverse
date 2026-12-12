// The moving pieces of the memory picture (./memory-picture.js). Each name tag and value block is an
// "actor": it glides to its goal, grows in when it appears, hops once when it changes, and shrinks
// away when it is no longer needed. Moves are measured in real time, so they feel the same on
// every screen, and they stop by themselves, so the picture can go still.
//
//   makeAnActor(piece)  → { piece, goal, size, sizeGoal, staying, hop }
//   moveTheActors(actors, share, timePassed, whenGone)  → true while any of them is still moving
//   putTheActorsInPlace(actors)  every actor at its goal at once
// `actors` is a Map; an actor that has shrunk away is taken out of it and its piece handed to whenGone.

import * as THREE from '../../../outside-libraries/three.js';

const HOP_TIME = 625; // milliseconds a hop lasts
const STILL_ENOUGH = 0.002; // closer than this to its goal, an actor has arrived

export const makeAnActor = (piece) => ({ piece, goal: new THREE.Vector3(), size: 0, sizeGoal: 1, staying: true, hop: 1 });

/** Move one actor `share` of the rest of the way. Gives back whether it is still moving. */
function moveTheActor(actor, share, timePassed) {
  const { piece, goal } = actor;
  actor.size += (actor.sizeGoal - actor.size) * share;
  piece.position.x += (goal.x - piece.position.x) * share;
  piece.position.z += (goal.z - piece.position.z) * share;
  actor.hop = Math.max(0, actor.hop - timePassed / HOP_TIME);
  const lift = actor.hop > 0 ? Math.sin(actor.hop * Math.PI) * 0.22 : 0;
  piece.scale.setScalar(Math.max(0.0001, actor.size * (1 + lift * 0.4)));
  piece.position.y = goal.y + lift * 0.9 - (actor.staying ? 0 : (1 - actor.size) * 0.4);
  return actor.hop > 0 || Math.abs(actor.sizeGoal - actor.size) > STILL_ENOUGH || Math.hypot(goal.x - piece.position.x, goal.z - piece.position.z) > STILL_ENOUGH;
}

export function moveTheActors(actors, share, timePassed, whenGone) {
  let moving = false;
  for (const [key, actor] of actors) {
    if (moveTheActor(actor, share, timePassed)) moving = true;
    if (!actor.staying && actor.size < 0.02) {
      actors.delete(key);
      whenGone(actor.piece);
    }
  }
  return moving;
}

export function putTheActorsInPlace(actors) {
  for (const actor of actors.values()) {
    actor.size = actor.sizeGoal;
    actor.hop = 0;
    actor.piece.position.copy(actor.goal);
    actor.piece.scale.setScalar(Math.max(0.0001, actor.size));
  }
}
