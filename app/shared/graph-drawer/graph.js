// A graph of notes (or universes) drawn as glowing dots joined by links, that you can drag, zoom,
// point at and click. The dots push and pull each other into place (./layout.js), the camera
// glides (./camera.js, camera.js), and every frame is drawn on the shared frame loop
// (./drawing.js, ./dots.js, ./names.js). The mouse and fingers: ./pointer.js.
//
//   const graph = new NoteGraph(drawingArea, { whenChosen, whenOpened });
//   graph.show(dots, links);   graph.start();   …   graph.close();
//
// Options:
//   small                a small graph (the one beside a note): smaller dots, no stars
//   settleBeforeShowing  lay the dots out before the first frame, instead of letting them move into place
//   keepDotsNearHome     each dot stays near its own homeX, homeY (the multiverse map)
//   sparksAlongLinks     sparks run along every link
//   mostZoom             how far in you can zoom (4 unless given)
//   whenChosen(dot)      a dot (or nothing: null) was clicked
//   whenOpened(dot)      a dot was double-clicked
//   whenPointedAt(dot)   the pointer moved onto a dot (or off every dot: null)
//   whenTheMapMoves()    the user dragged, zoomed or pinched the map, or dragged a dot

import { keepBetween, shareOfTheWayThisFrame, zoomAroundAPoint, glideCameraToward, Glide } from '../motion/map-camera.js';
import { frameLoop, MOVING, MOVING_GENTLY, RESTING } from '../motion/frame-loop.js';
import { SETTLED, radiusOf, placeDotsToStart, moveDotsOneStep } from './layout.js';
import { LEAST_ZOOM, cameraThatShowsEveryDot, cameraOnDot, dotNearestTheMiddle } from './camera.js';
import { drawTheGraph, makeBackgroundStars } from './drawing.js';
import { letTheUserMoveTheGraph } from './pointer.js';
import { penFor, rightNow, screenSharpness, sizeTheDrawingArea, whenTheSizeChanges, whereOnScreen } from '../screen-words.js';

const ONE_STEP = 1000 / 60; // the pushing and pulling is made for 60 steps a second, on any screen

export class NoteGraph {
  constructor(drawingArea, options = {}) {
    this.drawingArea = drawingArea;
    this.pen = penFor(drawingArea);
    this.options = { small: false, whenChosen() {}, whenOpened() {}, ...options };
    this.dots = [];
    this.links = [];
    this.dotById = new Map();
    this.neighbours = new Map(); // dot id → ids of the dots linked to it
    this.camera = { x: 0, y: 0, zoom: 1 };
    this.cameraGoal = null; // where the camera is gliding to
    this.energy = 0; // see ./layout.js
    this.pointedAt = null; // the id of the dot under the pointer
    this.chosen = null; // the id of the chosen dot
    this.hiddenCategories = new Set();
    this.matches = null; // the ids of the dots a search found, or null when there is no search
    this.namesShown = true;
    this.roomOnTheRight = 0;
    this.keepFitting = false; // keep every dot on screen while the layout settles
    this.following = null; // { id, zoom }: keep this dot in the middle while the layout settles
    this.touchedByTheUser = false;
    this.fingers = new Map();
    this.glide = new Glide();
    this.wheelGoal = null; // { zoom, x, y }: the zoom the mouse wheel is gliding to
    this.beingDragged = false;
    this.timeNotYetStepped = 0;
    this.running = false;
    this.width = this.height = 0;
    this.backgroundStars = makeBackgroundStars(this.options.small ? 0 : 150);
    this.stopFollowingThePointer = letTheUserMoveTheGraph(this);
    this.stopWatchingTheSize = whenTheSizeChanges(drawingArea.parentElement, () => this.resize());
    this.resize();
  }

  // ---------- what is shown ----------

  /** Show these dots ({ id, title, type, category, color, … }) and links ({ source, target, kind, bend }). */
  show(dots, links) {
    const placesBefore = this.dotById;
    this.dots = dots.map((dot) => ({ ...dot }));
    this.dotById = new Map(this.dots.map((dot) => [dot.id, dot]));
    this.links = links
      .filter((link) => this.dotById.has(link.source) && this.dotById.has(link.target))
      .map((link) => ({
        kind: link.kind,
        bend: link.bend || 0, // how far the link curves to one side; 0 is straight
        from: this.dotById.get(link.source),
        to: this.dotById.get(link.target),
        phase: Math.random(),
        sparkSpeeds: [0, 1, 2].map(() => 0.25 + Math.random() * 0.35),
      }));
    this.neighbours = new Map(this.dots.map((dot) => [dot.id, new Set()]));
    for (const link of this.links) {
      this.neighbours.get(link.from.id).add(link.to.id);
      this.neighbours.get(link.to.id).add(link.from.id);
    }
    for (const dot of this.dots) {
      dot.linkCount = this.neighbours.get(dot.id).size;
      dot.radius = radiusOf(dot, this.options.small);
      dot.visibility = 1;
      dot.speedX = dot.speedY = 0;
    }
    const isANewLayout = placeDotsToStart(this, placesBefore);
    this.energy = isANewLayout ? 1 : Math.max(this.energy, 0.5);
    this.keepFitting = true;
    if (this.options.settleBeforeShowing) this.settleNow();
    if (this.chosen && !this.dotById.has(this.chosen)) this.chosen = null;
    this.pointedAt = null;
    this.wake();
  }

  /** Small graphs appear already laid out: push and pull until still, and show the result at once. */
  settleNow() {
    for (let step = 0; step < 400 && this.energy >= SETTLED; step++) moveDotsOneStep(this);
    if (!this.width) return;
    this.camera = cameraThatShowsEveryDot(this);
    this.cameraGoal = null;
    this.keepFitting = false;
  }

  /** Stir the dots so they move into place again (after one is dragged). */
  shakeUp(strength = 0.35) {
    this.energy = Math.max(this.energy, strength);
    this.wake();
  }

  /** Light up this dot (the chosen one), or none. */
  choose(id) {
    this.chosen = id && this.dotById.has(id) ? id : null;
    this.wake();
  }

  /** Hide the dots of these categories. */
  hideCategories(categories) {
    this.hiddenCategories = categories;
    this.wake();
  }

  /** Keep these dots bright and fade the rest (a search), or null to show all. */
  markMatches(ids) {
    this.matches = ids;
    this.wake();
  }

  showNames(yes) {
    this.namesShown = yes;
    this.wake();
  }

  /** A side panel covers this many pixels on the right: centre the graph in the rest. */
  leaveRoomOnTheRight(pixels) {
    this.roomOnTheRight = pixels;
    this.wake();
  }

  // ---------- the camera ----------

  /** Glide to show every dot. */
  fitOnScreen() {
    this.touchedByTheUser = false;
    this.keepFitting = false;
    this.following = null;
    this.cameraGoal = cameraThatShowsEveryDot(this);
    this.wake();
  }

  /** Zoom in (more than 1) or out (less than 1) around the middle. */
  zoomBy(times) {
    this.touchedByTheUser = true;
    this.keepFitting = false;
    this.following = null;
    const from = this.cameraGoal || this.camera;
    const zoom = keepBetween(from.zoom * times, LEAST_ZOOM, this.options.mostZoom || 4);
    this.cameraGoal = zoomAroundAPoint(from, (this.width - this.roomOnTheRight) / 2, this.height / 2, zoom);
    this.options.whenTheMapMoves?.();
    this.wake();
  }

  /** Where a dot is on the screen, in pixels from the drawing area's top-left corner: { x, y, radius }. */
  placeOnScreenOf(id) {
    const dot = this.dotById.get(id);
    if (!dot) return null;
    const { camera } = this;
    return { x: dot.x * camera.zoom + camera.x, y: dot.y * camera.zoom + camera.y, radius: dot.radius * camera.zoom };
  }

  /** The shown dot nearest the middle of the view, if one is within `reach` screen pixels. */
  dotNearestTheMiddle(reach) {
    return dotNearestTheMiddle(this, reach);
  }

  /** Glide to a dot, and keep it in the middle while the layout is still settling. */
  flyTo(id, zoom = 1.35) {
    if (!this.dotById.has(id)) return;
    this.touchedByTheUser = true;
    this.keepFitting = false;
    this.following = { id, zoom: Math.max(this.camera.zoom, zoom) };
    this.keepFollowing();
    this.wake();
  }

  keepFollowing() {
    const dot = this.dotById.get(this.following.id);
    if (!dot) return (this.following = null);
    this.cameraGoal = cameraOnDot(this, dot, this.following.zoom);
    if (this.energy < 0.02) this.following = null; // settled: the camera can stop following
  }

  // ---------- running ----------

  /** Ask for a frame. Call after anything that changes what should be on screen. */
  wake() {
    this.drawing?.wake();
  }

  resize() {
    const box = whereOnScreen(this.drawingArea.parentElement);
    if (!box.width || !box.height) return;
    const isTheFirstTime = !this.width;
    this.sharpness = screenSharpness();
    this.width = box.width;
    this.height = box.height;
    sizeTheDrawingArea(this.drawingArea, this.width, this.height, this.sharpness);
    if (isTheFirstTime) this.camera = { x: this.width / 2, y: this.height / 2, zoom: this.options.small ? 1 : 0.9 };
    else if (!this.touchedByTheUser && !this.following) this.cameraGoal = cameraThatShowsEveryDot(this);
    if (!this.running) drawTheGraph(this, this.pen, rightNow(), 0);
    this.wake();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.drawing = frameLoop.add((timePassed, now) => this.drawOneFrame(timePassed, now));
  }

  stop() {
    this.running = false;
    this.drawing?.remove();
    this.drawing = null;
  }

  close() {
    this.stop();
    this.stopWatchingTheSize();
    this.stopFollowingThePointer();
  }

  /** Move the camera toward where it should be. Gives back true while it is moving. */
  moveTheCamera(timePassed) {
    let moving = false;
    if (this.keepFitting) {
      this.cameraGoal = cameraThatShowsEveryDot(this);
      if (this.energy < 0.03) this.keepFitting = false;
    }
    if (this.following) this.keepFollowing();
    if (this.wheelGoal) {
      // Glide toward the wheel's zoom, keeping the point under the pointer still.
      const goal = this.wheelGoal;
      const zoom = Math.exp(Math.log(this.camera.zoom) + (Math.log(goal.zoom) - Math.log(this.camera.zoom)) * shareOfTheWayThisFrame(timePassed, 55));
      const arrived = Math.abs(goal.zoom / zoom - 1) < 0.002;
      this.camera = zoomAroundAPoint(this.camera, goal.x, goal.y, arrived ? goal.zoom : zoom);
      if (arrived) this.wheelGoal = null;
      moving = true;
    }
    if (this.glide.isGliding) {
      const { across, down } = this.glide.moveFor(timePassed);
      this.camera.x += across;
      this.camera.y += down;
      moving = true;
    }
    if (this.cameraGoal) {
      const arrived = glideCameraToward(this.camera, this.cameraGoal, timePassed);
      if (arrived && !this.keepFitting && !this.following) this.cameraGoal = null;
      moving = true;
    }
    return moving;
  }

  /** One frame: move the dots and the camera, draw, and tell the frame loop how busy it is. */
  drawOneFrame(timePassed, now) {
    if (!this.width) return RESTING; // hidden (a closed side panel): nothing to draw until its size changes
    // The bead on the chosen dot's links is only for show. The big graph keeps it running; the small
    // one on a note page runs it only while the pointer is on a dot, so the page goes still.
    this.beadsAreRunning = Boolean(this.pointedAt || (this.chosen && !this.options.small));
    this.timeNotYetStepped = Math.min(this.timeNotYetStepped + timePassed, ONE_STEP * 3);
    for (; this.timeNotYetStepped >= ONE_STEP; this.timeNotYetStepped -= ONE_STEP) moveDotsOneStep(this);
    const dotsAreMoving = this.energy >= SETTLED || this.beingDragged;
    const cameraIsMoving = this.moveTheCamera(timePassed);
    const stillFading = drawTheGraph(this, this.pen, now, timePassed);
    if (dotsAreMoving || cameraIsMoving || stillFading) return MOVING;
    // Settled. Stars, sparks and the bead on a lit link are only for show: fewer frames will do.
    const somethingStillTwinkles = this.backgroundStars.length > 0 || this.options.sparksAlongLinks || this.beadsAreRunning;
    return somethingStillTwinkles ? MOVING_GENTLY : RESTING;
  }
}

/** The library's notes and links as a graph's dots and links. */
export function graphFromNotes(notes, links, colorOf) {
  return {
    dots: notes.map((note) => ({ id: note.id, title: note.title, type: note.type, category: note.category, color: colorOf(note) })),
    links,
  };
}
