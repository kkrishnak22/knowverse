// The moves a story's cast can make: walk somewhere, turn, bend a joint, hop, drive the rover over
// the dunes (laying its track), snore, let dust drift through the hangar's beam, ripple the flag,
// hold the cards. Each one is a move on the film's timeline, so pause, replay and skip stop it.
//
//   const moves = makeTheMoves({ tween, castNow })   await moves.walk([x, z], duration)

import { Interrupted } from '../../shared/motion/timeline.js';
import { ease } from './film-scripts.js';
import { heightOfTheGround } from './film-set/set.js';
import { poseForWalking, standStill } from './film-set/cast-pieces.js';

const steady = (share) => share;
const WHEEL_RADIUS = 0.21;

/** Keep doing a move again and again until the film is stopped. */
async function overAndOver(doItOnce) {
  try {
    for (let time = 0; ; time++) await doItOnce(time);
  } catch (problem) {
    if (!(problem instanceof Interrupted)) throw problem;
  }
}

export function makeTheMoves({ tween, castNow }) {
  const moves = {
    /** A spot on the ground: [x, height, z]. */
    onTheGround: (x, z) => [x, heightOfTheGround(x, z), z],
    /** Which way to turn to face a point on the plot (for a character built facing +z). */
    turnTowards: (thing, x, z) => Math.atan2(x - thing.position.x, z - thing.position.z),
    faceTowards: (thing, x, z) => (thing.rotation.y = moves.turnTowards(thing, x, z)),

    turn(thing, to, duration, curve) {
      const from = thing.rotation.y;
      return tween(duration, (share) => (thing.rotation.y = from + (to - from) * share), curve);
    },
    /** Bend a joint around one axis ('x', 'y' or 'z'). */
    bend(joint, axis, to, duration, curve) {
      const from = joint.rotation[axis];
      return tween(duration, (share) => (joint.rotation[axis] = from + (to - from) * share), curve);
    },
    hop: (thing, height, duration, groundY = thing.position.y, curve = steady) => tween(duration, (share) => (thing.position.y = groundY + Math.sin(Math.PI * share) * height), curve),

    /** The rover's head, on the plot (where the Zzz come from). */
    whereTheRoverHeadIs() {
      const { rover } = castNow();
      const facing = rover.rotation.y;
      return [rover.position.x + Math.cos(facing) * 0.38, rover.position.y + 1.62, rover.position.z - Math.sin(facing) * 0.38];
    },
    /** The rover sleeps: Zzz float up from its head and it breathes, until `snoring` drops to 0. */
    snore: () => overAndOver(() => tween(2600, (share) => {
      const { rig, sleepyZs, snoring } = castNow();
      const [x, y, z] = moves.whereTheRoverHeadIs();
      sleepyZs.forEach((letter, number) => {
        const risen = (share + number / sleepyZs.length) % 1;
        letter.position.set(x + risen * 0.5, y + risen * 0.95, z + 0.1 + risen * 0.3);
        letter.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * risen) * snoring * (0.22 + number * 0.08)));
        letter.rotation.z = Math.sin((risen + number) * 3) * 0.2;
      });
      rig.body.scale.y = 1 + Math.sin(share * Math.PI * 2) * 0.02 * snoring;
    }, steady)),
    snoreAs(loud, duration) {
      const from = castNow().snoring;
      return tween(duration, (share) => (castNow().snoring = from + (loud - from) * share));
    },
    /** Dust drifts down through the window's beam for as long as the film plays. */
    dustInTheAir: () => overAndOver((time) => tween(9000, (share) => {
      const dust = castNow().set.hangar.dust;
      dust.position.y = -((time + share) % 2) * 0.05;
      dust.rotation.y = Math.sin((time + share) * 0.7) * 0.03;
    }, steady)),

    /** Walk the astronaut to a spot, legs and arms swinging (a stride about every half unit). */
    walk([x, z], duration) {
      const { astronaut, astronautRig } = castNow();
      const [fromX, fromZ] = [astronaut.position.x, astronaut.position.z];
      moves.faceTowards(astronaut, x, z);
      const length = Math.hypot(x - fromX, z - fromZ);
      return tween(duration, (share) => {
        const [nowX, nowZ] = [fromX + (x - fromX) * share, fromZ + (z - fromZ) * share];
        astronaut.position.set(nowX, heightOfTheGround(nowX, nowZ), nowZ);
        poseForWalking(astronautRig, (length * share * Math.PI) / 0.48, Math.min(1, Math.sin(Math.PI * Math.min(1, share * 1.15)) * 3));
      }, steady).then(() => standStill(astronautRig));
    },

    /** Drive the rover in a straight line over the ground (it tilts with the slope), laying track `leg`. */
    drive(from, to, duration, leg, curve = ease.inOut) {
      const cast = castNow();
      const { rover, rig, set } = cast;
      const turnedAtTheStart = cast.wheelTurn;
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const [alongX, alongZ] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
      return tween(duration, (share) => {
        const [x, z] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
        rover.position.set(x, heightOfTheGround(x, z), z);
        rig.tilt.rotation.z = Math.atan2(heightOfTheGround(x + alongX * 0.4, z + alongZ * 0.4) - heightOfTheGround(x - alongX * 0.4, z - alongZ * 0.4), 0.8);
        cast.wheelTurn = turnedAtTheStart - (length * share) / WHEEL_RADIUS; // rolls, does not slide
        rig.wheels.forEach((wheel) => (wheel.rotation.z = cast.wheelTurn));
        set.reveal(leg, share);
      }, curve);
    },

    /** The flag ripples, dying away over `duration`. */
    rippleTheFlag(duration) {
      const flag = castNow().set.flag;
      const corners = flag.geometry.attributes.position;
      const resting = flag.userData.rest;
      return tween(duration, (share) => {
        for (let corner = 0; corner < corners.count; corner++) {
          const out = resting[corner * 3];
          corners.setZ(corner, Math.sin(out * 9 - share * 26) * 0.07 * out * 1.6 * (1 - share * 0.7));
        }
        corners.needsUpdate = true;
      }, steady);
    },

    /** The cards in the astronaut's hands, fanned out in front of the chest (`lift` raises them). */
    holdTheCards(lift = 0) {
      const { astronaut, cards } = castNow();
      const facing = astronaut.rotation.y;
      const [forwardX, forwardZ] = [Math.sin(facing), Math.cos(facing)];
      cards.forEach((card, number) => {
        const side = (number - 1) * 0.36;
        card.visible = true;
        card.position.set(astronaut.position.x + forwardX * 0.42 + forwardZ * side, astronaut.position.y + 1.0 + lift - Math.abs(number - 1) * 0.04, astronaut.position.z + forwardZ * 0.42 - forwardX * side);
        card.rotation.set(0, facing, (1 - number) * 0.12);
      });
    },
  };
  return moves;
}
