// Camera arithmetic shared by every map you can drag and zoom (the multiverse, each universe's
// graph). A camera is { x, y, zoom }: a point on the map is drawn on the screen at
//   map point × zoom + (x, y).
//
// Nothing here touches the page, so it is all tested (tests/map-camera.test.js). All motion is
// measured in real time (milliseconds), never "per frame", so it feels the same on every screen.

/** The value, but never below `lowest` or above `highest`. */
export const keepBetween = (value, lowest, highest) => Math.max(lowest, Math.min(highest, value));

/**
 * How much of the remaining way to cover in `timePassed` milliseconds, when it should take about
 * `slowness` milliseconds to cover most of it (a glide that slows down as it arrives).
 */
export const shareOfTheWayThisFrame = (timePassed, slowness) => 1 - Math.exp(-timePassed / slowness);

/** Zoom to `zoom` while the map point under the screen point (x, y) stays under it. */
export function zoomAroundAPoint(camera, x, y, zoom) {
  const growth = zoom / camera.zoom;
  return { zoom, x: x - (x - camera.x) * growth, y: y - (y - camera.y) * growth };
}

/** The map point under a screen point. */
export const mapPointUnder = (camera, x, y) => ({ x: (x - camera.x) / camera.zoom, y: (y - camera.y) / camera.zoom });

/**
 * Move `camera` part of the way toward `goal` (it changes `camera`). Gives back true once it has
 * arrived. The zoom moves in equal steps of growth rather than equal amounts, which makes a move
 * and a zoom together look like one straight glide instead of a curve.
 */
export function glideCameraToward(camera, goal, timePassed, slowness = 110) {
  const share = shareOfTheWayThisFrame(timePassed, slowness);
  camera.x += (goal.x - camera.x) * share;
  camera.y += (goal.y - camera.y) * share;
  camera.zoom = Math.exp(Math.log(camera.zoom) + (Math.log(goal.zoom) - Math.log(camera.zoom)) * share);
  const arrived = Math.abs(goal.x - camera.x) < 0.25 && Math.abs(goal.y - camera.y) < 0.25 && Math.abs(goal.zoom / camera.zoom - 1) < 0.001;
  if (arrived) Object.assign(camera, goal);
  return arrived;
}

/**
 * The camera that shows a box of the map ({ left, top, right, bottom }) in the middle of a screen
 * area ({ width, height }), with `margin` pixels of room around it.
 */
export function cameraThatShowsTheBox({ left, top, right, bottom }, { width, height }, { margin = 0, leastZoom = 0.15, mostZoom = 4 } = {}) {
  const zoom = keepBetween(Math.min(width / (right - left + margin * 2), height / (bottom - top + margin * 2)), leastZoom, mostZoom);
  return { zoom, x: width / 2 - ((left + right) / 2) * zoom, y: height / 2 - ((top + bottom) / 2) * zoom };
}

/**
 * The glide after a flick, like a map flicked with a finger. While dragging, tell it where the
 * pointer is (followThePointer); when the pointer lets go (letGo) it works out how fast it was
 * moving, and each frame moveFor(timePassed) says how far to move the map as it slows down.
 */
export class Glide {
  constructor({ friction = 240, slowestSpeed = 0.02, lookBack = 90 } = {}) {
    this.friction = friction; // milliseconds: how long the slowing down takes
    this.slowestSpeed = slowestSpeed; // pixels a millisecond: slower than this, the glide stops
    this.lookBack = lookBack; // milliseconds of the latest movement used to measure the flick
    this.recentPoints = [];
    this.speedAcross = this.speedDown = 0;
  }

  /** Where the pointer is now (screen pixels) at `time` (milliseconds). */
  followThePointer(x, y, time) {
    this.recentPoints.push({ x, y, time });
    while (this.recentPoints.length > 2 && time - this.recentPoints[0].time > this.lookBack) this.recentPoints.shift();
  }

  /** The pointer let go at `time`: work out how fast it was flicked. Gives back whether it glides. */
  letGo(time) {
    const points = this.recentPoints;
    this.recentPoints = [];
    const first = points[0];
    const last = points.at(-1);
    const heldStillBeforeLettingGo = last && time - last.time > 60;
    if (!first || !last || last === first || heldStillBeforeLettingGo) return this.stop();
    const howLong = Math.max(1, last.time - first.time);
    this.speedAcross = (last.x - first.x) / howLong;
    this.speedDown = (last.y - first.y) / howLong;
    if (Math.hypot(this.speedAcross, this.speedDown) < 0.1) this.stop(); // barely moved
    return this.isGliding;
  }

  stop() {
    this.speedAcross = this.speedDown = 0;
    this.recentPoints = [];
    return false;
  }

  get isGliding() {
    return this.speedAcross !== 0 || this.speedDown !== 0;
  }

  /** Move on by `timePassed` milliseconds. Gives back how far to move the map: { across, down } pixels. */
  moveFor(timePassed) {
    if (!this.isGliding) return { across: 0, down: 0 };
    // The exact distance covered while the speed fades away smoothly over that time.
    const speedKept = Math.exp(-timePassed / this.friction);
    const across = this.speedAcross * this.friction * (1 - speedKept);
    const down = this.speedDown * this.friction * (1 - speedKept);
    this.speedAcross *= speedKept;
    this.speedDown *= speedKept;
    if (Math.hypot(this.speedAcross, this.speedDown) < this.slowestSpeed) this.stop();
    return { across, down };
  }
}
