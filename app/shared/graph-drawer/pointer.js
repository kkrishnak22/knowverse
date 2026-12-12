// What the mouse and fingers do to a graph: drag the map (it glides on when flicked), drag a dot,
// pinch or turn the wheel to zoom, point at a dot to light it up, click to choose, double-click
// to open.
//
//   const stop = letTheUserMoveTheGraph(graph);

import { keepBetween, mapPointUnder } from '../motion/map-camera.js';
import { LEAST_ZOOM, dotUnder } from './camera.js';
import { whenPointed, setThePointerLook, rightNow } from '../screen-words.js';

const DOUBLE_CLICK_TIME = 350; // milliseconds
const MOVE_BEFORE_A_DRAG = 4; // pixels: a smaller wobble is still a click

/** The user has taken over the camera: stop every automatic move. */
function theUserTakesTheCamera(graph) {
  graph.touchedByTheUser = true;
  graph.keepFitting = false;
  graph.following = null;
}

/** Zoom so the camera's zoom is `zoom`, keeping the point (x, y) still, and tell whoever listens. */
function zoomTo(graph, zoom, x, y) {
  const growth = zoom / graph.camera.zoom;
  graph.cameraGoal = null;
  graph.camera = { zoom, x: x - (x - graph.camera.x) * growth, y: y - (y - graph.camera.y) * growth };
  graph.options.whenTheMapMoves?.();
}

/** Tell whoever listens when the pointer moves onto a different dot (or off every dot: null). */
function pointAt(graph, dot) {
  const id = dot ? dot.id : null;
  if (id === graph.pointedAt) return;
  graph.pointedAt = id;
  graph.options.whenPointedAt?.(dot || null);
}

const distanceBetween = (one, other) => Math.hypot(one.x - other.x, one.y - other.y);

export function letTheUserMoveTheGraph(graph) {
  const area = graph.drawingArea;
  const mostZoom = graph.options.mostZoom || 4;
  let drag = null; // { dot (or null for the map), start, last, moved }
  let pinch = null; // { distance, zoom } when two fingers came down
  let lastClick = { id: null, time: 0 };

  function press(point) {
    graph.fingers.set(point.finger, point);
    theUserTakesTheCamera(graph);
    graph.wheelGoal = null;
    graph.glide.stop(); // touching the map catches it mid-glide
    graph.beingDragged = true;
    graph.wake();
    if (graph.fingers.size === 2) {
      const [one, other] = [...graph.fingers.values()];
      pinch = { distance: distanceBetween(one, other), zoom: graph.camera.zoom };
      drag = null;
      return;
    }
    drag = { dot: dotUnder(graph, point.x, point.y), start: point, last: point, moved: false };
  }

  function pinchToZoom() {
    const [one, other] = [...graph.fingers.values()];
    const zoom = keepBetween((pinch.zoom * distanceBetween(one, other)) / pinch.distance, LEAST_ZOOM, mostZoom);
    zoomTo(graph, zoom, (one.x + other.x) / 2, (one.y + other.y) / 2);
  }

  function dragTo(point) {
    if (!drag.moved && distanceBetween(point, drag.start) > MOVE_BEFORE_A_DRAG) {
      drag.moved = true;
      graph.options.whenTheMapMoves?.();
    }
    if (drag.moved) {
      graph.cameraGoal = null;
      if (drag.dot) {
        const { dot } = drag;
        dot.held = true;
        Object.assign(dot, mapPointUnder(graph.camera, point.x, point.y));
        if (graph.options.keepDotsNearHome) (dot.homeX = dot.x), (dot.homeY = dot.y); // a dragged dot stays where it is dropped
        graph.shakeUp(0.3);
      } else {
        graph.camera.x += point.x - drag.last.x;
        graph.camera.y += point.y - drag.last.y;
        graph.glide.followThePointer(point.x, point.y, point.time);
      }
      setThePointerLook(area, 'grabbing');
    }
    drag.last = point;
  }

  function move(point) {
    graph.wake();
    if (graph.fingers.has(point.finger)) graph.fingers.set(point.finger, point);
    if (pinch && graph.fingers.size === 2) return pinchToZoom();
    if (drag) return dragTo(point);
    const dot = dotUnder(graph, point.x, point.y);
    pointAt(graph, dot);
    setThePointerLook(area, dot ? 'pointer' : 'grab');
  }

  /** A click without a drag: choose the dot (or nothing), or open it on a second click. */
  function click(dot) {
    const id = dot ? dot.id : null;
    const now = rightNow();
    if (id && lastClick.id === id && now - lastClick.time < DOUBLE_CLICK_TIME) {
      graph.options.whenOpened(dot);
      lastClick = { id: null, time: 0 };
      return;
    }
    lastClick = { id, time: now };
    graph.chosen = id;
    graph.options.whenChosen(dot || null);
  }

  function lift(point) {
    graph.fingers.delete(point.finger);
    if (graph.fingers.size < 2) pinch = null;
    graph.beingDragged = graph.fingers.size > 0;
    graph.wake();
    if (!drag) return;
    const { dot, moved } = drag;
    drag = null;
    if (moved && !dot) graph.glide.letGo(point.time); // a flick keeps gliding
    if (dot) dot.held = false;
    setThePointerLook(area, dot ? 'pointer' : 'grab');
    if (!moved) click(dot);
  }

  function wheel(turn) {
    turn.stopTheUsualAction(); // the page itself does not scroll
    theUserTakesTheCamera(graph);
    graph.cameraGoal = null;
    graph.glide.stop();
    // Quick turns add up into one zoom that the camera glides to.
    const from = graph.wheelGoal?.zoom ?? graph.camera.zoom;
    const zoom = keepBetween(from * Math.exp(-turn.amount * (turn.withControl ? 0.01 : 0.0016)), LEAST_ZOOM, mostZoom);
    graph.wheelGoal = { zoom, x: turn.x, y: turn.y };
    graph.options.whenTheMapMoves?.();
    graph.wake();
  }

  function leave() {
    if (!drag) pointAt(graph, null);
    graph.wake();
  }

  setThePointerLook(area, 'grab');
  return whenPointed(area, { press, move, lift, leave, wheel });
}
