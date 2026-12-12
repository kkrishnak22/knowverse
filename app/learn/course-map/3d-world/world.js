// The 3D journey world: a Mars highway with a raised city for every chapter, a pad for every
// level, chapter 1's lesson scenes, and the rover that drives between pads. This file puts the
// pieces together and keeps them moving; each piece lives in a file of its own:
//   worldStage (drawing machine, lights)   worldRoad   worldGround   worldPads   worldCities and
//   buildings   scenes3d (lesson scenes)   worldScatter (rocks, lights)   mapRover   worldWarmUp
//   worldCamera   worldPointer (mouse and finger)   worldStory (handing it to a story)
// It draws only when something changed, so the screen goes idle when nothing moves.
//
//   const world = await buildTheWorld(where, { chapters, whenChosen, whenPointedAt, whenDrawn })
//   world.colourThePads(states)   world.choose(level, { glide, zoom })   world.glideTo(x, z, { duration, zoom })
//   world.parkTheRover(level)   await world.driveTheRover(from, to)   world.makeRoomForThePanels({ right, bottom })
//   world.giveToAStory(sceneNumber) → a story's handle   world.throwAway()
// `whenDrawn(view)` is told after every picture: view.whereIsTheLevel(level) and
// view.whereOnScreen(x, y, z) give { x, y, on } in pixels, for the labels.

import * as THREE from '../../../../outside-libraries/three.js';
import { frameLoop, MOVING, RESTING } from '../../../shared/motion/frame-loop.js';
import { keepBetween } from '../../../shared/motion/map-camera.js';
import { slowInSlowOut } from '../../../shared/motion/change-over-time.js';
import { giveTheBrowserAMoment } from '../../../shared/browser-words.js';
import { whenTheSizeChanges, visibleWidthOf, visibleHeightOf, theUserWantsLessMotion } from '../../../shared/screen-words.js';
import { rng } from '../../../shared/landscape-noise.js';
import { placeTheWorld } from '../map-layout.js';
import { makeTheMaterials, PAD_RADIUS, ROAD_HALF_WIDTH } from './look.js';
import { setUpTheStage, drawThePicture } from './stage.js';
import { buildTheRoad } from './road.js';
import { buildTheGround } from './ground.js';
import { buildThePads, colourThePads, chooseThePad, padsStillMoving } from './pads.js';
import { makeTheBuilders } from './buildings.js';
import { buildTheCities } from './cities.js';
import { buildTheLessonScenes } from './lesson-scenes.js';
import { joinByMaterial } from './road-shapes.js';
import { scatterOverTheSand } from './scattered-things.js';
import { buildTheMapRover } from './student-rover.js';
import { warmUpTheWorld } from './warm-up.js';
import { makeTheCamera } from './camera.js';
import { followThePointer } from './pointer.js';
import { handTheWorldToAStory } from './hand-to-a-film.js';

const ROVER_SIZE = 1.42;
const LABEL_HEIGHT = 2.6; // metres above a pad: clear of it at the zoomed-out view

/** What every builder works with: where to put shapes, and lists of what to throw away at the end. */
function makeTheKit(stage, layout) {
  const shapes = new Set();
  const pictures = [];
  const kit = {
    scene: stage.scene,
    materials: makeTheMaterials(),
    layout,
    shapes,
    pictures,
    into: stage.scene, // where put() adds a shape (the buildings go into a group that is joined after)
    keepShape: (shape) => (shapes.add(shape), shape),
    keepTexture: (picture) => (pictures.push(picture), picture),
    put(shape, material, x = 0, y = 0, z = 0, parent = kit.into) {
      const piece = new THREE.Mesh(kit.keepShape(shape), material);
      piece.position.set(x, y, z);
      piece.castShadow = piece.receiveShadow = true;
      parent.add(piece);
      return piece;
    },
  };
  return kit;
}

/** The buildings, the lesson scenes beside chapter 1's pads, then the buildings joined into a few shapes. */
async function buildTheCitiesAndScenes(kit, found) {
  const buildings = new THREE.Group();
  kit.scene.add(buildings);
  kit.into = buildings;
  const softShadow = (x, z, acrossX, acrossZ = acrossX, strength = 1) => found.shadows.push({ x, z, acrossX, acrossZ, strength });
  const build = makeTheBuilders(kit, { roadSampled: found.roadSampled, random: found.random, softShadow });
  await buildTheCities(kit, build, found);
  kit.into = kit.scene;
  const lessonScenes = buildTheLessonScenes({ materials: kit.materials, pads: kit.layout.pads.filter((pad) => pad.chapter === 0), road: found.road, roadHalfWidth: ROAD_HALF_WIDTH });
  lessonScenes.shapes.forEach(kit.keepShape);
  found.taken.push(...lessonScenes.footprints);
  kit.scene.add(lessonScenes.group);
  await giveTheBrowserAMoment();
  const oldShapes = buildings.children.map((piece) => piece.geometry);
  joinByMaterial(buildings).forEach(kit.keepShape);
  for (const shape of oldShapes) (kit.shapes.delete(shape), shape.dispose());
  return { buildings, lessonScenes };
}

/** Build everything, a step at a time so the page stays free. */
async function buildEverything(stage, layout) {
  await giveTheBrowserAMoment();
  const kit = makeTheKit(stage, layout);
  const road = buildTheRoad(kit);
  buildTheGround(kit, road);
  const pads = buildThePads(kit);
  const found = { ...road, taken: [], shadows: [], random: rng(5) };
  const { buildings, lessonScenes } = await buildTheCitiesAndScenes(kit, found);
  await scatterOverTheSand(kit, found, found.shadows);
  const rover = new THREE.Group();
  const roverParts = buildTheMapRover(kit.materials);
  roverParts.userData.shapes.forEach(kit.keepShape);
  roverParts.scale.setScalar(ROVER_SIZE);
  rover.add(roverParts);
  kit.scene.add(rover);
  return { kit, road, pads, buildings, lessonScenes, rover };
}

/** The rover on the road: put it at a place (0 to 1 along) facing which way it drives, and find where it parks for a level. */
function makeTheRoverDriver(rover, road, layout) {
  const placeAt = (along, facing = 1) => {
    along = keepBetween(along, 0, 1);
    const point = road.line.getPointAt(along);
    const heading = road.line.getTangentAt(along);
    rover.position.set(point.x, 0.06, point.z);
    rover.rotation.y = Math.atan2(-heading.x * facing, -heading.z * facing);
  };
  const parkingPlaceFor = (level) => {
    const number = layout.pads.findIndex((pad) => pad.id === level);
    return number < 0 ? null : road.padPlaces[number] - (PAD_RADIUS + 3.2) / road.length; // just short of the pad, facing it
  };
  return { placeAt, parkingPlaceFor };
}

/** Throw away everything the world made: shapes, paints, pictures, the drawing machine. */
function throwAwayTheWorld(stage, kit) {
  const theMaps = new Set(Object.values(kit.materials));
  stage.scene.traverse((thing) => {
    if (!thing.isMesh) return;
    thing.geometry?.dispose();
    if (!theMaps.has(thing.material)) [thing.material].flat().forEach((paint) => paint?.dispose());
  });
  for (const shape of kit.shapes) shape.dispose();
  for (const paint of theMaps) paint.dispose();
  for (const picture of kit.pictures) picture.dispose();
  stage.scene.environment?.dispose();
  stage.softCorners?.dispose();
  stage.bloom?.dispose();
  stage.composer?.dispose();
  stage.renderer.dispose();
  stage.renderer.forceContextLoss?.();
  stage.renderer.domElement.remove();
}

export async function buildTheWorld(where, { chapters, whenChosen, whenPointedAt, whenDrawn }) {
  const layout = placeTheWorld(chapters);
  const stage = setUpTheStage(where);
  const built = await buildEverything(stage, layout);
  const { kit, road, pads, buildings, lessonScenes, rover } = built;
  const view = makeTheCamera(stage, layout.bounds, layout.pads[0] ?? { x: 0, z: 0 });
  const driver = makeTheRoverDriver(rover, road, layout);
  await warmUpTheWorld(stage, { buildings, pictures: kit.pictures, aim: view.aim });

  const state = { needsDrawing: true, drive: null, thrownAway: false };
  const forTheLabels = {
    whereOnScreen: view.whereOnScreen,
    whereIsTheLevel(level) {
      const pad = layout.pads.find((onePad) => onePad.id === level);
      return pad ? view.whereOnScreen(pad.x, LABEL_HEIGHT + (pads.pads.get(level)?.height || 0), pad.z) : { x: 0, y: 0, on: false };
    },
  };
  const drawer = frameLoop.add((timePassed) => drawAFrame(timePassed));
  const drawAgain = () => ((state.needsDrawing = true), drawer.wake());

  function moveTheRover(timePassed) {
    const drive = state.drive;
    drive.timeSoFar += timePassed;
    const share = Math.min(1, drive.timeSoFar / drive.duration);
    driver.placeAt(drive.from + (drive.to - drive.from) * slowInSlowOut(share), Math.sign(drive.to - drive.from) || 1);
    if (share < 1) return;
    state.drive = null;
    drive.whenDone();
  }

  function drawAFrame(timePassed) {
    if (state.thrownAway) return RESTING;
    const cameraMoved = view.moveThisFrame(timePassed);
    const padsMoved = padsStillMoving(pads.pads, timePassed);
    const roverMoved = Boolean(state.drive);
    if (roverMoved) moveTheRover(timePassed);
    const moving = cameraMoved || padsMoved || roverMoved;
    if (moving || state.needsDrawing) {
      view.aim();
      drawThePicture(stage);
      state.needsDrawing = false;
      whenDrawn?.(forTheLabels);
    }
    return moving ? MOVING : RESTING;
  }

  function fitTheScreen() {
    const [width, height] = [visibleWidthOf(where), visibleHeightOf(where)];
    stage.renderer.setSize(Math.max(1, width), Math.max(1, height), false);
    if (stage.composer) {
      stage.composer.setPixelRatio(stage.renderer.getPixelRatio());
      stage.composer.setSize(Math.max(1, width), Math.max(1, height));
    }
    view.fitTheScreen(width, height);
    drawAgain();
  }

  const stopFollowingThePointer = followThePointer(stage, view, pads.touchable, { whenChosen, whenPointedAt, whenMoved: drawAgain });
  const stopWatchingTheSize = whenTheSizeChanges(where, fitTheScreen);
  fitTheScreen();

  const world = {
    layout,
    colourThePads(states) {
      colourThePads(pads.pads, states, kit.materials);
      drawAgain();
    },
    choose(level, { glide = true, zoom = null } = {}) {
      chooseThePad(pads.pads, level);
      const pad = layout.pads.find((onePad) => onePad.id === level);
      if (pad && glide) view.glideTo(pad.x, pad.z, { zoom });
      drawAgain();
    },
    glideTo(x, z, settings) {
      view.glideTo(x, z, settings);
      drawAgain();
    },
    parkTheRover(level) {
      const place = driver.parkingPlaceFor(level);
      if (place == null) return;
      driver.placeAt(place);
      drawAgain();
    },
    driveTheRover(fromLevel, toLevel) {
      const [from, to] = [driver.parkingPlaceFor(fromLevel), driver.parkingPlaceFor(toLevel)];
      if (from == null || to == null || theUserWantsLessMotion()) {
        world.parkTheRover(toLevel);
        return Promise.resolve();
      }
      return new Promise((whenDone) => {
        state.drive = { from, to, timeSoFar: 0, duration: keepBetween(Math.abs(to - from) * road.length * 140, 900, 2600), whenDone };
        drawer.wake();
      });
    },
    makeRoomForThePanels({ right = 0, bottom = 0 }) {
      if (right === view.panels.right && bottom === view.panels.bottom) return;
      Object.assign(view.panels, { right, bottom });
      fitTheScreen();
    },
    /** Hand the camera to a story on lesson scene `sceneNumber`'s plot (null if there is none, or one is playing). */
    giveToAStory(sceneNumber) {
      const place = lessonScenes.anchors[sceneNumber];
      if (!place || view.shot) return null;
      return handTheWorldToAStory({ stage, view, materials: kit.materials, lessonScenes, rover, screen: view.screen, drawAgain }, place);
    },
    throwAway() {
      state.thrownAway = true;
      stopFollowingThePointer();
      stopWatchingTheSize();
      drawer.remove();
      throwAwayTheWorld(stage, kit);
    },
  };
  return world;
}
