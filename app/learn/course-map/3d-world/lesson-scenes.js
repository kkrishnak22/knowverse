// Chapter 1's four lesson scenes on the 3D course map: little funny moments beside pads 01–04,
// each acting out its lesson's idea with a buddy rover (big eyes) and chibi astronauts
// (./lesson-scene-cast.js).
//   1 Instructions: the rover sleeps until an astronaut hands it a strip of command cards.
//   2 Step by step: same cards, different order — one rover reaches the flag, one tips into a crater.
//   3 Its language: a "?" bubble beside a confused rover; the exact command lights three tiles.
//   4 On its own: plan done, RUN pressed, an astronaut relaxes; a tiny bug bumps the rover into a rock.
//
//   buildTheLessonScenes({ materials, pads, road, roadHalfWidth }) → { group, shapes, footprints, anchors }
// Each scene is joined into one shape per material (few to draw). No words in the world: those
// stay in the labels and the panel. `anchors` say where each scene stands ({ x, z, turn, scale }),
// so a story can play on the same plot; `footprints` ({ x, z, radius }) keep buildings off them.

import * as THREE from '../../../../outside-libraries/three.js';
import { roundedBox } from './rounded-shapes.js';
import { makeTheSceneCast, piece, group } from './lesson-scene-cast.js';
import { joinByMaterial } from './road-shapes.js';

const SCENE_SIZE = 1.7; // a buddy rover ends up about the map rover's size, so faces read at the map's zoom
const SCENE_RADIUS = 2.3; // before sizing

/** 1 · Instructions: asleep until it gets the cards. */
function instructionsScene(cast, materials, plot) {
  cast.tileGrid(plot, 2, 2, 0.35, -0.9, 0.9);
  cast.buddyRover(plot, 'sleep', 0.35, -0.9, -0.35);
  cast.sleepyZ(plot, 0.95, 2.0, -1.3, 0.4);
  cast.sleepyZ(plot, 1.25, 2.5, -1.55, 0.55);
  cast.sleepyZ(plot, 1.6, 3.15, -1.8, 0.72);
  cast.astronaut(plot, -1.05, 0.55, 0.75, { arms: 'hold' });
  for (const card of [0, 1, 2]) piece(plot, roundedBox(0.34, 0.03, 0.26, 0.02, 1), materials.sceneGlow, -0.62 + card * 0.3, 0.98 + card * 0.06, 0.32 - card * 0.26, -0.25, 0.6, 0.12);
}

/** 2 · Step by step: the right order reaches the flag, the wrong order tips into a crater. */
function stepByStepScene(cast, materials, plot) {
  cast.buddyRover(plot, 'happy', -0.65, 0.45, 0.25);
  piece(plot, new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8), materials.metal, -1.45, 0.75, 0.15);
  piece(plot, new THREE.PlaneGeometry(0.6, 0.38), materials.sceneFlag, -1.15, 1.32, 0.15);
  piece(plot, new THREE.TorusGeometry(0.68, 0.22, 8, 24), materials.rock, 0.85, 0.16, -1.05, Math.PI / 2);
  piece(plot, new THREE.CircleGeometry(0.65, 24), materials.dark, 0.85, 0.1, -1.05, -Math.PI / 2).castShadow = false;
  cast.buddyRover(plot, 'panic', 0.4, -1.1, 0, [0, -0.45]); // rolled over: its wheels sink into the crater
  cast.sweatDrop(plot, 0.55, 1.9, -0.75, 1.1);
  for (let mark = 0; mark < 4; mark++) piece(plot, roundedBox(0.14, 0.02, 0.36, 0.01, 1), materials.dark, 0.1 + mark * 0.16, 0.04, 0.55 - mark * 0.36, 0, 0.35, 0).castShadow = false; // skid marks
}

/** 3 · Its language: plain English confuses it, an exact command moves it exactly 3 tiles. */
function itsLanguageScene(cast, materials, plot) {
  cast.astronaut(plot, -0.8, 0.65, 0.5, { arms: 'wave' });
  const bubble = group(plot, -0.8, 2.15, 0.6);
  piece(bubble, roundedBox(1.0, 0.68, 0.14, 0.12), materials.white);
  piece(bubble, new THREE.ConeGeometry(0.13, 0.3, 8), materials.white, 0.12, -0.44, 0, Math.PI, 0, 0.3);
  cast.questionMark(bubble, 0, 0, 0.1, 1);
  cast.buddyRover(plot, 'dizzy', 0.1, -1.5, 0.2);
  for (const tile of [0, 1, 2]) piece(plot, roundedBox(0.78, 0.05, 0.78, 0.03, 1), materials.sceneGo, 1.0, 0.04, -1.6 + tile * 0.85).castShadow = false;
  cast.buddyRover(plot, 'happy', 1.0, 0.1, -0.15);
}

/** 4 · On its own: RUN pressed, feet up; a tiny bug bumps the rover into a rock. */
function onItsOwnScene(cast, materials, plot) {
  piece(plot, roundedBox(0.85, 0.7, 0.55, 0.08), materials.metal, -0.9, 0.35, -1.45);
  piece(plot, new THREE.CylinderGeometry(0.16, 0.16, 0.08, 16), materials.sceneGo, -0.9, 0.74, -1.28);
  piece(plot, new THREE.PlaneGeometry(1.1, 0.8), materials.sceneHolo, -0.9, 1.55, -1.55);
  for (let line = 0; line < 3; line++) piece(plot, roundedBox(0.62 - line * 0.12, 0.05, 0.02, 0.01, 1), materials.sceneGlow, -0.95, 1.78 - line * 0.2, -1.53);
  const chair = group(plot, -0.95, 0, 0.45, -Math.PI / 2 + 0.55);
  piece(chair, roundedBox(0.9, 0.1, 0.6, 0.04), materials.accentMars, 0, 0.3, 0);
  piece(chair, roundedBox(0.1, 0.6, 0.6, 0.04), materials.accentMars, -0.42, 0.55, 0, 0, 0, 0.35);
  cast.astronaut(chair, 0.05, 0, Math.PI / 2, { sitting: true, sunglasses: true, arms: 'hold' });
  piece(chair, new THREE.CylinderGeometry(0.13, 0.1, 0.24, 12), materials.beacon, 0.38, 0.95, 0.18);
  cast.buddyRover(plot, 'dizzy', 0.75, -0.45, -0.45, [0, -0.12]);
  piece(plot, new THREE.DodecahedronGeometry(0.5, 0), materials.rock, 1.25, 0.32, -1.4);
  const bug = group(plot, 1.2, 0.85, -1.15);
  piece(bug, new THREE.SphereGeometry(0.11, 10, 8), materials.dark, 0, 0, 0, 0, 0, 0, [1.3, 0.8, 1]);
  for (const side of [-0.08, 0.08]) piece(bug, new THREE.CylinderGeometry(0.012, 0.012, 0.16, 4), materials.dark, 0.08, 0.1, side, 0, 0, -0.5);
  cast.starBurst(plot, 1.0, 1.35, -0.95, 0.85);
}

const SCENES = [instructionsScene, stepByStepScene, itsLanguageScene, onItsOwnScene];

/**
 * Where a scene stands: right behind its pad, on the far side of the road (away from the camera),
 * turned to follow the road. Local +x runs along the road, local +z points back towards it.
 */
function placeBehindThePad(pad, road, roadHalfWidth) {
  const nearest = road.reduce((best, point) => ((point.x - pad.x) ** 2 + (point.z - pad.z) ** 2 < (best.x - pad.x) ** 2 + (best.z - pad.z) ** 2 ? point : best));
  const awayFromTheCamera = nearest.acrossZ < 0 ? 1 : -1; // the camera looks from +z
  const back = roadHalfWidth + 1.3 + 1.25 * SCENE_SIZE; // the scene's front edge stops just behind the kerb
  const x = pad.x + nearest.acrossX * awayFromTheCamera * back;
  const z = pad.z + nearest.acrossZ * awayFromTheCamera * back;
  const turn = -Math.atan2(-nearest.acrossZ * awayFromTheCamera, -nearest.acrossX * awayFromTheCamera) + Math.PI / 2;
  return { x, z, turn, scale: SCENE_SIZE };
}

export function buildTheLessonScenes({ materials, pads, road, roadHalfWidth }) {
  const cast = makeTheSceneCast(materials);
  const scenes = new THREE.Group();
  const anchors = [];
  SCENES.forEach((buildTheScene, number) => {
    const pad = pads[number];
    if (!pad) return;
    const anchor = placeBehindThePad(pad, road, roadHalfWidth);
    anchors.push(anchor);
    const plot = group(scenes, anchor.x, 0, anchor.z, anchor.turn, anchor.scale);
    cast.scenePlot(plot);
    buildTheScene(cast, materials, plot);
  });
  const oldShapes = new Set();
  scenes.traverse((thing) => thing.isMesh && oldShapes.add(thing.geometry));
  const shapes = joinByMaterial(scenes);
  for (const shape of oldShapes) shape.dispose(); // the joined copies are all that is drawn
  const footprints = anchors.map(({ x, z }) => ({ x, z, radius: SCENE_RADIUS * SCENE_SIZE }));
  return { group: scenes, shapes, footprints, anchors };
}
