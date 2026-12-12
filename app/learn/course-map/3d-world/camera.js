// The camera over the 3D journey world. It looks down at a spot on the ground from a fixed angle
// and a distance (zoom), glides to a pad, keeps moving a little after a drag (like a thrown map),
// and centres things in the part of the screen the panels leave free. A story can take it over
// with any position, aim and lens (`shot`).
//
//   const view = makeTheCamera(stage, bounds, firstSpot)
//   view.glideTo(x, z, { duration, zoom })   view.panBy(across, down)   view.zoomTo(distance)
//   view.moveThisFrame(timePassed) → true while still moving   view.aim()   view.whereOnScreen(x, y, z)

import * as THREE from '../../../../outside-libraries/three.js';
import { shareOfTheWayThisFrame, keepBetween, Glide } from '../../../shared/motion/map-camera.js';
import { slowInSlowOut } from '../../../shared/motion/change-over-time.js';
import { theUserWantsLessMotion } from '../../../shared/screen-words.js';
import { VIEW, LENS_DISTANCE } from './look.js';
import { SHADOW_SHARPNESS } from './stage.js';

const START_DISTANCE = 64; // far enough to see a whole city and the highway
const GLIDE_SCALE = 40; // the glide works in bigger numbers than metres

export function makeTheCamera(stage, bounds, firstSpot) {
  const { camera, sun } = stage;
  const spot = { x: firstSpot.x, z: firstSpot.z, distance: START_DISTANCE * LENS_DISTANCE, distanceGoal: START_DISTANCE * LENS_DISTANCE };
  const panels = { right: 0, bottom: 0 }; // room the panels cover
  const screen = { width: 1, height: 1 };
  const glide = new Glide({ friction: 320 });
  let flight = null;
  let fit = 1; // a tall, narrow screen (a phone) stands further back, so it sees as much road as a wide one
  let lensNow = { lens: VIEW.lens, panelShare: 1 };

  const nearest = () => 30 * fit * LENS_DISTANCE;
  const farthest = () => 120 * fit * LENS_DISTANCE;
  const keepOnTheMap = () => {
    spot.x = keepBetween(spot.x, bounds.x0, bounds.x1);
    spot.z = keepBetween(spot.z, bounds.z0 + 2, bounds.z1 - 2);
  };

  /** Set the lens, and how much of the panels' room the picture moves over for (1 = all, 0 = none). */
  function setTheLens(lens, panelShare) {
    if (lensNow.lens === lens && lensNow.panelShare === panelShare) return;
    lensNow = { lens, panelShare };
    camera.fov = lens;
    camera.setViewOffset(screen.width, screen.height, panels.right * 0.82 * panelShare, (panels.bottom / 2) * panelShare, screen.width, screen.height);
    camera.updateProjectionMatrix();
  }

  const point = new THREE.Vector3();
  const view = {
    spot, panels, screen, glide,
    shot: null, // { pos, look, fov, offset } while a story films
    /** Where the map's camera stands, looking at the spot. */
    mapEye(out = new THREE.Vector3()) {
      return out.set(
        spot.x + spot.distance * Math.sin(VIEW.tilt) * Math.sin(VIEW.turn),
        spot.distance * Math.cos(VIEW.tilt),
        spot.z + spot.distance * Math.sin(VIEW.tilt) * Math.cos(VIEW.turn));
    },

    /** The map's own view right now (where a story starts and ends). */
    mapShot: () => ({ pos: view.mapEye(), look: new THREE.Vector3(spot.x, 0, spot.z), fov: VIEW.lens, offset: 1 }),

    /** Point the camera (and the sun's shadow box, snapped to its dots so shadows never shimmer). */
    aim() {
      const shot = view.shot;
      if (shot) {
        camera.position.copy(shot.pos);
        camera.lookAt(shot.look);
        setTheLens(shot.fov, shot.offset);
      } else {
        view.mapEye(camera.position);
        camera.lookAt(spot.x, 0, spot.z);
        setTheLens(VIEW.lens, 1);
      }
      const lookingAt = shot ? shot.look : spot;
      const dot = stage.shadowSpan / SHADOW_SHARPNESS;
      const x = Math.round(lookingAt.x / dot) * dot;
      const z = Math.round(lookingAt.z / dot) * dot;
      sun.target.position.set(x, 0, z);
      sun.position.set(x + stage.sunFrom.x, stage.sunFrom.y, z + stage.sunFrom.z);
    },

    /** The screen changed size (or the panels did): fit the picture, and stand further back on narrow screens. */
    fitTheScreen(width, height) {
      screen.width = Math.max(1, width);
      screen.height = Math.max(1, height);
      camera.aspect = screen.width / screen.height;
      const freeShape = Math.max(1, screen.width - panels.right) / Math.max(1, screen.height - panels.bottom);
      const newFit = keepBetween(1.3 / freeShape, 1, 1.9);
      spot.distance *= newFit / fit;
      spot.distanceGoal *= newFit / fit;
      fit = newFit;
      lensNow = { lens: NaN, panelShare: NaN };
      view.aim();
      spot.distanceGoal = keepBetween(spot.distanceGoal, nearest(), farthest());
      spot.distance = keepBetween(spot.distance, nearest(), farthest());
    },

    /** Move the view by screen pixels (right, down), whichever way the camera faces. */
    panBy(across, down) {
      const metresPerPixel = spot.distance / 900;
      spot.x += (Math.cos(VIEW.turn) * across + Math.sin(VIEW.turn) * down) * metresPerPixel;
      spot.z += (-Math.sin(VIEW.turn) * across + Math.cos(VIEW.turn) * down) * metresPerPixel;
      keepOnTheMap();
    },

    /** Move the spot by metres (a drag keeps the grabbed ground under the hand), and let it glide on after. */
    moveBy(acrossX, acrossZ, time) {
      spot.x += acrossX;
      spot.z += acrossZ;
      keepOnTheMap();
      glide.followThePointer(spot.x * GLIDE_SCALE, spot.z * GLIDE_SCALE, time);
    },

    zoomTo(distance) {
      spot.distanceGoal = keepBetween(distance, nearest(), farthest());
    },
    stop() {
      flight = null;
      glide.stop();
    },

    /** Glide to look at (x, z): halfway between it and the highway, so a city and its road share the view. */
    glideTo(x, cityZ, { duration = null, zoom = null } = {}) {
      const z = cityZ * 0.5;
      glide.stop();
      const zoomed = zoom ? keepBetween(zoom * fit * LENS_DISTANCE, nearest(), farthest()) : 0;
      if (theUserWantsLessMotion() || duration === 0) {
        [spot.x, spot.z] = [x, z];
        if (zoomed) spot.distance = spot.distanceGoal = zoomed;
        flight = null;
        return;
      }
      const far = Math.hypot(x - spot.x, z - spot.z);
      flight = { from: { x: spot.x, z: spot.z, distance: spot.distance }, to: { x, z, distance: zoomed }, timeSoFar: 0, duration: duration ?? keepBetween(500 + far * 18, 500, 1600) };
    },

    /** Move for one frame: a glide to a spot, a throw after a drag, and the zoom. Gives back true while moving. */
    moveThisFrame(timePassed) {
      let moving = false;
      if (flight) {
        flight.timeSoFar += timePassed;
        const share = Math.min(1, flight.timeSoFar / flight.duration);
        const eased = slowInSlowOut(share);
        spot.x = flight.from.x + (flight.to.x - flight.from.x) * eased;
        spot.z = flight.from.z + (flight.to.z - flight.from.z) * eased;
        if (flight.to.distance) spot.distance = flight.from.distance + (flight.to.distance - flight.from.distance) * eased;
        if (share >= 1) {
          if (flight.to.distance) spot.distanceGoal = spot.distance;
          flight = null;
        }
        moving = true;
      } else if (glide.isGliding) {
        const { across, down } = glide.moveFor(timePassed);
        spot.x += across / GLIDE_SCALE;
        spot.z += down / GLIDE_SCALE;
        keepOnTheMap();
        moving = true;
      }
      if (Math.abs(spot.distance - spot.distanceGoal) > 0.01) {
        spot.distance += (spot.distanceGoal - spot.distance) * shareOfTheWayThisFrame(timePassed, 120);
        moving = true;
      }
      return moving;
    },
    /** Where a point of the world is on screen, in pixels (`on` is false when it is off screen). */
    whereOnScreen(x, y, z) {
      point.set(x, y, z).project(camera);
      return { x: (point.x * 0.5 + 0.5) * screen.width, y: (-point.y * 0.5 + 0.5) * screen.height, on: point.z < 1 && Math.abs(point.x) < 1.15 && Math.abs(point.y) < 1.15 };
    },
  };
  return view;
}
