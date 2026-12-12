// The memory picture: a small 3D world that shows what Python's memory looks like at one step of a
// program. The left platform holds the NAMES (a row of name tags for each running function, the
// global names first); the right one holds the VALUES in memory, coloured by kind. Glowing arrows
// show which value each name points to. show(step) moves everything from what is on screen now to
// the new step: values grow in, tags slide, values nothing uses any more shrink away. When nothing
// is moving it draws nothing (it rests on the shared frame loop).
//
//   const picture = makeTheMemoryPicture(where, { canBeTouched })
//   picture.show(step, { instant })   picture.clear()   picture.zoomBy(times)   picture.resetView()
//   picture.throwAway()
//
// Used by every lesson that runs code (the Live Lab, ../live-lab/live-lab.js). Where things go: ./plan.js.
// The pieces: ./pieces.js. How they move: ./actors.js. The arrows: ./arrows.js.
// The platforms: ./platforms.js. The camera and lights: ./stage.js.

import { frameLoop, MOVING, RESTING } from '../../shared/motion/frame-loop.js';
import { shareOfTheWayThisFrame, keepBetween } from '../../shared/motion/map-camera.js';
import { make } from '../../shared/page-pieces.js';
import { putInside, removeFromPage, setText, switchLook } from '../../shared/browser-words.js';
import { theUserWantsLessMotion, whenTheSizeChanges, whenPointed, moveSmoothlyTo, visibleWidthOf } from '../../shared/screen-words.js';
import { colourOfKind, hoverTextForAValue, hoverTextForAName } from './looks.js';
import { valuesToShow, placeTheNameTags, spotForSlot, firstFreeSlot, fingerprintOf } from './plan.js';
import { makeANameTag, makeAValueBlock, wordsOnTheFloor, throwAwayThePiece } from './pieces.js';
import { makeAnActor, moveTheActors, putTheActorsInPlace } from './actors.js';
import { makeTheArrows } from './arrows.js';
import { makeThePlatforms } from './platforms.js';
import { makeTheMemoryStage } from './stage.js';

const FIRST_VIEW = { yaw: 0.42, pitch: 0.8 };
const PIECES_GLIDE = 110; // milliseconds: the pieces cover most of the way in about this long
const PLATFORMS_GLIDE = 160; // milliseconds: the platforms and the camera, a little more slowly

const zoomTo = (view, zoom) => (view.zoomGoal = keepBetween(zoom, 0.55, 2.2));

function takeOffTheStage(picture, piece) {
  picture.stage.scene.remove(piece);
  throwAwayThePiece(piece);
}

/** The value's actor, made or given a new block when its value has changed (a list grew, say), which makes it hop. */
function valueActorFor(picture, id, value, heap) {
  const fingerprint = fingerprintOf(value, heap);
  let actor = picture.values.get(id);
  if (actor && actor.fingerprint !== fingerprint) {
    const newBlock = makeAValueBlock(value, heap);
    newBlock.position.copy(actor.piece.position);
    newBlock.scale.copy(actor.piece.scale);
    takeOffTheStage(picture, actor.piece);
    actor.piece = newBlock;
    actor.hop = 1;
    picture.stage.scene.add(newBlock);
  }
  if (!actor) {
    actor = makeAnActor(makeAValueBlock(value, heap));
    picture.stage.scene.add(actor.piece);
    picture.values.set(id, actor);
  }
  actor.fingerprint = fingerprint;
  return actor;
}

function showTheValues(picture, shown, heap, frames) {
  const { values, slots } = picture;
  for (const id of shown) if (!slots.has(id)) slots.set(id, firstFreeSlot(slots.values()));
  for (const [id, actor] of values) {
    if (shown.has(id)) continue;
    Object.assign(actor, { staying: false, sizeGoal: 0 });
    slots.delete(id);
  }
  for (const id of shown) {
    const actor = valueActorFor(picture, id, heap[id], heap);
    const names = frames.flatMap((frame) => frame.vars).filter(([, named]) => named === id).map(([name]) => name);
    actor.piece.userData.tip = hoverTextForAValue(heap[id], names);
    Object.assign(actor, { staying: true, sizeGoal: 1 });
    const spot = spotForSlot(slots.get(id));
    actor.goal.set(spot.x, 0, spot.z);
    if (actor.size === 0) actor.piece.position.set(spot.x, 0, spot.z);
  }
}

function showTheNameTags(picture, tags, heap) {
  const { nameTags } = picture;
  for (const tag of tags) {
    let actor = nameTags.get(tag.key);
    if (!actor) {
      actor = makeAnActor(makeANameTag(tag.name, tag.frameName));
      picture.stage.scene.add(actor.piece);
      nameTags.set(tag.key, actor);
    } else if (actor.pointsTo !== tag.id) actor.hop = 1;
    actor.pointsTo = tag.id;
    actor.piece.userData.tip = hoverTextForAName(tag.name, heap[tag.id]);
    Object.assign(actor, { staying: true, sizeGoal: 1 });
    actor.goal.set(tag.x, 0, tag.z);
    if (actor.size === 0) actor.piece.position.set(tag.x - 1.2, 0, tag.z); // a new tag slides in from the left
  }
  const kept = new Set(tags.map((tag) => tag.key));
  for (const [key, actor] of nameTags) if (!kept.has(key)) Object.assign(actor, { staying: false, sizeGoal: 0 });
}

function showTheRowTitles(picture, titles) {
  for (const title of picture.titles) takeOffTheStage(picture, title);
  picture.titles = titles.map(({ words, isTheFirst, z }) => {
    const title = wordsOnTheFloor(words, 40, isTheFirst ? '#6c7491' : '#a5b4fc');
    title.scale.setScalar(0.62);
    title.position.set(-3.55, 0.06, z);
    picture.stage.scene.add(title);
    return title;
  });
}

function fitThePlatforms({ platforms, nameTags, values }) {
  const footprintsOf = (actors) => [...actors.values()].filter((actor) => actor.staying).map(({ goal, piece }) => ({ x: goal.x, z: goal.z, width: piece.userData.width, depth: piece.userData.depth }));
  platforms.fitAround(footprintsOf(nameTags), footprintsOf(values));
}

function showTheStep(picture, step) {
  const heap = step.heap || {};
  const frames = step.frames || [];
  const { shown, insideLinks } = valuesToShow(step);
  showTheValues(picture, shown, heap, frames);
  const { tags, titles } = placeTheNameTags(frames);
  showTheRowTitles(picture, titles);
  showTheNameTags(picture, tags, heap);
  const links = [...tags.map((tag) => ({ kind: 'name', tag: picture.nameTags.get(tag.key), to: tag.id })), ...insideLinks.map((link) => ({ kind: 'inside', ...link }))];
  picture.arrows.replace(links, (id) => colourOfKind(heap[id]?.kind));
  fitThePlatforms(picture);
}

function clearThePicture(picture) {
  for (const actor of [...picture.nameTags.values(), ...picture.values.values()]) takeOffTheStage(picture, actor.piece);
  picture.nameTags.clear();
  picture.values.clear();
  picture.slots.clear();
  showTheRowTitles(picture, []);
  picture.arrows.replace([], colourOfKind);
  fitThePlatforms(picture);
}

function drawAFrame(picture, timePassed) {
  const { stage, platforms, view } = picture;
  const quickly = shareOfTheWayThisFrame(timePassed, PIECES_GLIDE);
  const whenGone = (piece) => takeOffTheStage(picture, piece);
  view.zoom += (view.zoomGoal - view.zoom) * quickly;
  const stillMoving = [
    Math.abs(view.zoomGoal - view.zoom) > 0.001,
    moveTheActors(picture.nameTags, quickly, timePassed, whenGone),
    moveTheActors(picture.values, quickly, timePassed, whenGone),
    platforms.moveThisFrame(shareOfTheWayThisFrame(timePassed, PLATFORMS_GLIDE)),
  ].includes(true);
  stage.aimTheCamera(platforms.aim, view);
  picture.arrows.follow(picture.values);
  stage.draw();
  return stillMoving ? MOVING : RESTING;
}

function showTheHoverTextAt(picture, tip, point) {
  const touchable = [...picture.nameTags.values(), ...picture.values.values()].filter((actor) => actor.staying).map((actor) => actor.piece);
  const words = picture.stage.hoverTextAt(point, [...touchable, ...picture.platforms.touchable]);
  switchLook(tip, 'show', Boolean(words));
  if (!words) return;
  setText(tip, words);
  moveSmoothlyTo(tip, Math.min(visibleWidthOf(picture.stage.canvas) - 230, Math.max(8, point.x + 14)), point.y + 16);
}

/** Drag to turn the picture, the wheel to zoom, and hover text for whatever is under the mouse. Gives back a function that stops it. */
function letThePictureBeTurned(picture, where, wake) {
  const { view } = picture;
  const tip = make('div', { class: 'kv-tip' });
  putInside(where, tip);
  const hideTheTip = () => switchLook(tip, 'show', false);
  let drag = null;
  const stopFollowing = whenPointed(picture.stage.canvas, {
    press: (point) => {
      drag = { x: point.x, y: point.y, yaw: view.yaw, pitch: view.pitch };
      hideTheTip();
    },
    move: (point) => {
      if (!drag) return showTheHoverTextAt(picture, tip, point);
      view.yaw = drag.yaw - (point.x - drag.x) * 0.006;
      view.pitch = keepBetween(drag.pitch + (point.y - drag.y) * 0.004, 0.25, 1.25);
      wake();
    },
    lift: () => (drag = null),
    leave: hideTheTip,
    wheel: (turn) => {
      turn.stopTheUsualAction();
      zoomTo(view, view.zoomGoal * (turn.amount > 0 ? 0.9 : 1.1));
      wake();
    },
  });
  return () => {
    stopFollowing();
    removeFromPage(tip);
  };
}

export function makeTheMemoryPicture(where, { canBeTouched = true } = {}) {
  const stage = makeTheMemoryStage(where);
  const picture = {
    stage,
    platforms: makeThePlatforms(stage.scene),
    arrows: makeTheArrows(stage.scene),
    nameTags: new Map(), // `frame number:frame name:name` → actor
    values: new Map(), // value id → actor
    slots: new Map(), // value id → its place in the values' columns (kept while it stays)
    titles: [],
    view: { ...FIRST_VIEW, zoom: 1, zoomGoal: 1 },
  };
  const drawing = frameLoop.add((timePassed) => drawAFrame(picture, timePassed));
  const fitTheScreen = () => {
    stage.fitTheScreen();
    drawing.wake();
  };
  fitTheScreen();
  const stops = [whenTheSizeChanges(where, fitTheScreen)];
  if (canBeTouched) stops.push(letThePictureBeTurned(picture, where, drawing.wake));
  return {
    /** Move to a tracer step; `instant` (or a wish for less motion) puts everything in place at once. */
    show(step, { instant = false } = {}) {
      if (!step) return;
      showTheStep(picture, step);
      if (instant || theUserWantsLessMotion()) {
        putTheActorsInPlace(picture.nameTags);
        putTheActorsInPlace(picture.values);
        picture.platforms.jumpToPlace();
      }
      drawing.wake();
    },
    /** Take everything away (a brand-new program is about to run). */
    clear() {
      clearThePicture(picture);
      drawing.wake();
    },
    zoomBy(times) {
      zoomTo(picture.view, picture.view.zoomGoal * times);
      drawing.wake();
    },
    resetView() {
      Object.assign(picture.view, FIRST_VIEW, { zoomGoal: 1 });
      drawing.wake();
    },
    throwAway() {
      drawing.remove();
      stops.forEach((stop) => stop());
      clearThePicture(picture);
      picture.arrows.throwAway();
      picture.platforms.throwAway();
      stage.throwAway();
    },
  };
}
