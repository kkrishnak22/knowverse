// A story's camera. Shots are written in plot units (./film-scripts.js); this turns them into places on
// the map, steps back on narrow screens, rides with or pans after a character when a shot says so,
// adds a slow, living drift (like a camera on a fluid head), and aims the world's camera every
// frame the film plays. A paused film draws once and goes idle. ?director can take it over.
//
//   const camera = makeTheStoryCamera({ handle, root, clock, timeline, tween, castNow })
//   camera.cut(shot)   await camera.move(toShot, duration, curve)   camera.setTheDrift(0 | 1)

import * as THREE from '../../../outside-libraries/three.js';
import { MOVING, RESTING } from '../../shared/motion/frame-loop.js';
import { theUserWantsLessMotion, visibleWidthOf, visibleHeightOf } from '../../shared/screen-words.js';
import { ease, cameraBetweenShots } from './film-scripts.js';

const asList = (point) => [point.x, point.y, point.z];
const asShotLists = (shot) => ({ pos: asList(shot.pos), look: asList(shot.look), fov: shot.fov, offset: shot.offset });

export function makeTheStoryCamera({ handle, root, clock, timeline, tween, castNow }) {
  const onTheMap = (x, y, z) => asList(handle.whereOnTheMap(x, y, z));
  // Shots are framed for a wide screen. A narrow one (a phone held upright) sees less from side to
  // side, so the camera steps back along its line of sight until about as much fits across: only
  // part of the way (the cast would get tiny) unless the shot asks for more (`fit`, up to 1).
  const stepBack = (fit = 0.62) => {
    const shape = visibleWidthOf(root) / Math.max(1, visibleHeightOf(root));
    return Math.min(2.4, Math.max(1, (1.6 / shape) ** fit));
  };
  /** A camera below what it looks at steps back level, so a low angle never sinks into the ground. */
  const backAlongTheLine = (value, look, axis, howFar) => (axis === 1 && value < look ? value : look + (value - look) * howFar);
  /** A shot in plot units → on the map (stepped back on narrow screens). */
  const placeTheShot = ({ pos, look, fov, fit }) => {
    const howFar = stepBack(fit);
    return { pos: onTheMap(...pos.map((value, axis) => backAlongTheLine(value, look[axis], axis, howFar))), look: onTheMap(...look), fov, offset: 0 };
  };

  let framed = asShotLists(handle.mapView()); // the shot as framed, before the drift
  let following = null; // { who, shot } while a shot rides with (follow) or pans after (pan) a character
  let takenOver = null; // the director's framing, while it has the camera
  let drift = 0;
  let live = true;

  function withTheDrift(shot) {
    if (theUserWantsLessMotion() || drift === 0) return shot;
    // A few centimetres, a few seconds per sway.
    const time = clock.now / 1000;
    const sway = Math.min(0.12, Math.hypot(...shot.pos.map((value, axis) => value - shot.look[axis])) * 0.006) * drift;
    return {
      ...shot,
      pos: [shot.pos[0] + Math.sin(time * 0.37) * sway, shot.pos[1] + Math.sin(time * 0.29 + 1.3) * sway * 0.6, shot.pos[2] + Math.cos(time * 0.23) * sway],
      look: [shot.look[0] + Math.sin(time * 0.31 + 2) * sway * 0.25, shot.look[1] + Math.cos(time * 0.27) * sway * 0.2, shot.look[2]],
    };
  }

  /** Where the camera is now (on the map), drift included. */
  function whereItIsNow() {
    if (takenOver) return takenOver;
    if (!following) return withTheDrift(framed);
    const at = asList(following.who.position);
    const { pos, look, fov } = following.shot.cam;
    return withTheDrift(placeTheShot({ pos: following.shot.pan ? pos : pos.map((value, axis) => value + at[axis]), look: look.map((value, axis) => value + at[axis]), fov }));
  }

  const position = new THREE.Vector3();
  const aimedAt = new THREE.Vector3();
  const drawer = clock.add(() => {
    if (!live) return RESTING;
    if (clock.fastForwarding) return MOVING;
    const shot = whereItIsNow();
    position.set(...shot.pos);
    const cast = castNow();
    if (cast) cast.set.dome.position.copy(handle.plot.worldToLocal(position.clone())); // the sky travels with the camera
    handle.aimTheCamera({ pos: position, look: aimedAt.set(...shot.look), fov: shot.fov, offset: shot.offset });
    return timeline.paused || !timeline.running ? RESTING : MOVING;
  });

  return {
    wake: () => drawer.wake(),
    setTheDrift: (amount) => (drift = amount),
    stopFollowing: () => (following = null),
    /** Cut to a shot's framing. */
    cut(shot) {
      const who = shot.follow || shot.pan;
      following = who ? { who: castNow()[who], shot } : null;
      framed = placeTheShot(shot.cam);
      drawer.wake();
    },
    /** Move from where the camera is to `to` (plot units) over `duration`. */
    move(to, duration, curve = ease.inOut) {
      const from = framed;
      const goal = placeTheShot(to);
      return tween(duration, (share) => (framed = cameraBetweenShots(from, goal, share)), curve);
    },
    /** For ?director: the camera now in plot units { pos, look, fov }, as a shot list would write it. */
    asAShot() {
      const shot = whereItIsNow();
      const toThePlot = (point) => asList(handle.plot.worldToLocal(new THREE.Vector3(...point))).map((value) => Math.round(value * 100) / 100);
      const look = toThePlot(shot.look);
      const howFar = stepBack();
      const pos = toThePlot(shot.pos).map((value, axis) => Math.round(backAlongTheLine(value, look[axis], axis, 1 / howFar) * 100) / 100);
      return { pos, look, fov: Math.round(shot.fov * 10) / 10 };
    },
    /** For ?director: take the camera ({ pos, look, fov } in plot units), or give it back with null. */
    takeOver(shot) {
      takenOver = shot ? placeTheShot(shot) : null;
      drawer.wake();
    },
    stop() {
      live = false;
      drawer.remove();
    },
  };
}
