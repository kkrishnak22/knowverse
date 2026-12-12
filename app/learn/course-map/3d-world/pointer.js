// Mouse and finger on the 3D journey world: drag to move the map (it keeps going a little after
// a quick throw), wheel or pinch to zoom, a two-finger touchpad scroll to move, tap a pad to choose
// it, and a hand pointer over a pad. Nothing reacts while a story has the camera.
//
//   const stop = followThePointer(stage, view, touchable, { whenChosen, whenPointedAt, whenMoved })

import * as THREE from '../../../../outside-libraries/three.js';
import { whenPointed, setThePointerLook, theUserWantsLessMotion, visibleWidthOf, visibleHeightOf } from '../../../shared/screen-words.js';
import { addLook, removeLook } from '../../../shared/browser-words.js';

const HOW_FAR_BEFORE_A_DRAG = 6; // pixels: a smaller move is still a tap

/** Find what is under a point on the screen: the ground there, or the pad. */
function makeTheFinder(stage, touchable) {
  const ray = new THREE.Raycaster();
  const screenPoint = new THREE.Vector2();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const aimAt = ({ x, y }) => {
    const area = stage.renderer.domElement;
    screenPoint.set((x / visibleWidthOf(area)) * 2 - 1, -(y / visibleHeightOf(area)) * 2 + 1);
    ray.setFromCamera(screenPoint, stage.camera);
  };
  return {
    groundUnder(point) {
      aimAt(point);
      return ray.ray.intersectPlane(ground, new THREE.Vector3());
    },
    levelUnder(point) {
      aimAt(point);
      return ray.intersectObjects(touchable, false)[0]?.object.userData.level || null;
    },
  };
}

export function followThePointer(stage, view, touchable, { whenChosen, whenPointedAt, whenMoved }) {
  const area = stage.renderer.domElement;
  const find = makeTheFinder(stage, touchable);
  const fingers = new Map();
  let drag = null;
  let pinch = null;
  let pointedAt = null;
  const aStoryHasTheCamera = () => Boolean(view.shot);
  const distanceBetweenTheFingers = () => {
    const [one, two] = [...fingers.values()];
    return Math.hypot(one.x - two.x, one.y - two.y) || 1;
  };

  function press(point) {
    if (aStoryHasTheCamera()) return;
    fingers.set(point.finger, point);
    view.stop();
    if (fingers.size === 1) {
      const grabbed = find.groundUnder(point);
      drag = grabbed && { grabbed, from: point, moved: false };
    } else if (fingers.size === 2) {
      pinch = { distance: distanceBetweenTheFingers(), zoom: view.spot.distanceGoal };
      drag = null;
    }
  }

  function dragTheMap(point) {
    if (!drag.moved && Math.hypot(point.x - drag.from.x, point.y - drag.from.y) < HOW_FAR_BEFORE_A_DRAG) return;
    drag.moved = true;
    addLook(area, 'dragging');
    // Keep the grabbed ground under the hand: the map moves with it.
    view.aim();
    stage.camera.updateMatrixWorld();
    const under = find.groundUnder(point);
    if (!under) return;
    view.moveBy(drag.grabbed.x - under.x, drag.grabbed.z - under.z, point.time);
    whenMoved();
  }

  function showWhatIsPointedAt(point) {
    const level = find.levelUnder(point);
    if (level === pointedAt) return;
    pointedAt = level;
    setThePointerLook(area, level ? 'pointer' : '');
    whenPointedAt(level);
  }

  function move(point) {
    if (aStoryHasTheCamera()) return;
    if (fingers.has(point.finger)) fingers.set(point.finger, point);
    if (pinch && fingers.size === 2) {
      view.zoomTo(pinch.zoom * (pinch.distance / distanceBetweenTheFingers()));
      whenMoved();
    } else if (drag) dragTheMap(point);
    else if (point.isAMouse) showWhatIsPointedAt(point);
  }

  function lift(point) {
    fingers.delete(point.finger);
    if (pinch && fingers.size < 2) pinch = null;
    if (drag?.moved) {
      if (!theUserWantsLessMotion()) view.glide.letGo(point.time);
      whenMoved();
    } else if (drag && point.isALift) {
      const level = find.levelUnder(point);
      if (level) whenChosen(level);
    }
    drag = null;
    removeLook(area, 'dragging');
  }

  function leave() {
    if (!pointedAt) return;
    pointedAt = null;
    setThePointerLook(area, '');
    whenPointedAt(null);
  }

  function wheel(turn) {
    turn.stopTheUsualAction();
    if (aStoryHasTheCamera()) return;
    view.stop();
    // A touchpad's two-finger scroll moves the map; a mouse wheel (or a touchpad pinch) zooms.
    const aTouchpadScroll = !turn.withControl && Math.abs(turn.sideways) > 0 && !turn.inLines && Math.abs(turn.amount) < 40;
    if (aTouchpadScroll) view.panBy(turn.sideways, turn.amount);
    else view.zoomTo(view.spot.distanceGoal * Math.exp(turn.amount * (turn.withControl ? 0.01 : 0.0012)));
    whenMoved();
  }

  return whenPointed(area, { press, move, lift, leave, wheel });
}
