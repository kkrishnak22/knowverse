// The hangar of the "Instructions" film set, where the rover sleeps: walls with a side door and a
// high window, an arched roof, a big door whose slats roll up, a front wall that lifts away for the
// shots inside (like a real film set), shelves and crates, warm pendant lamps, a beam of evening
// light with dust in it, and the card printer on the back wall. Each piece is added to `set`.
// `build` is the set's builder (./set.js).

import * as THREE from '../../../../outside-libraries/three.js';
import { sameRandomNumbersEveryTime } from '../../../shared/number-helpers.js';
import { roundedBox } from '../../course-map/3d-world/rounded-shapes.js';
import { PLACES } from './ground.js';
import { beamPicture, glowPicture, screenPicture } from './pictures.js';

const WALL_HEIGHT = 2.6;
const BACK_X = -12.5;
const FRONT_X = -3.5;
const HALF_DEPTH = 3; // the walls stand at z = ±3
const WALL_THICKNESS = 0.16;
const MIDDLE_X = (BACK_X + FRONT_X) / 2;
const noShadows = { castsAShadow: false, takesShadows: false };
const roofHeight = { stretched: [1, 0.5, 1] }; // the round roof squashed to half its height

/** A wall from x0 to x1 and from y0 up to y1, at depth z. */
const wall = (build, parent, x0, x1, y0, y1, z) => build.shape(parent, new THREE.BoxGeometry(x1 - x0, y1 - y0, WALL_THICKNESS), build.paints.shell, (x0 + x1) / 2, (y0 + y1) / 2, z);

/** The floor, with painted lines, the rover's parking box and hazard stripes. */
function floorAndLines(build, inside) {
  const { paints } = build;
  build.shape(inside, new THREE.BoxGeometry(FRONT_X - BACK_X + 0.4, 0.12, HALF_DEPTH * 2 + 0.4), paints.floor, MIDDLE_X, -0.06, 0, { castsAShadow: false });
  const line = (x, z, width, depth) => build.shape(inside, new THREE.BoxGeometry(width, 0.01, depth), paints.paint, x, 0.005, z, { castsAShadow: false });
  line(-6.6, -1.05, 2.2, 0.06);
  line(-6.6, 1.05, 2.2, 0.06);
  line(-7.7, 0, 0.06, 2.16);
  for (let stripe = 0; stripe < 6; stripe++) line(-11.8 + stripe * 0.35, 2.3, 0.18, 0.5);
}

/** The back wall with the side door (a panel that swings outward) and a high window, and the end walls. */
function wallsAndSideDoor(build, set, inside) {
  const { paints } = build;
  const [doorX] = PLACES.sideDoor;
  const back = -HALF_DEPTH;
  wall(build, inside, BACK_X, doorX - 0.5, 0, WALL_HEIGHT, back);
  wall(build, inside, doorX + 0.5, -7.3, 0, WALL_HEIGHT, back);
  wall(build, inside, -5.7, FRONT_X, 0, WALL_HEIGHT, back);
  wall(build, inside, -7.3, -5.7, 0, 1.55, back);
  wall(build, inside, -7.3, -5.7, 2.3, WALL_HEIGHT, back);
  wall(build, inside, doorX - 0.5, doorX + 0.5, 1.95, WALL_HEIGHT, back);
  build.shape(inside, new THREE.BoxGeometry(1.6, 0.06, 0.2), paints.rib, -6.5, 1.55, back); // the window's frame
  build.shape(inside, new THREE.BoxGeometry(0.06, 0.75, 0.2), paints.rib, -6.5, 1.92, back);
  build.shape(inside, new THREE.PlaneGeometry(1.6, 0.75), paints.glowDoor, -6.5, 1.92, back - 0.3, noShadows); // the warm sky behind it
  set.hangar.sideGlow = build.shape(inside, new THREE.PlaneGeometry(1.1, 2.1), paints.glowDoor, doorX, 1.0, back - 0.35, noShadows);
  set.hangar.sideDoor = build.group(inside, doorX - 0.47, 0, back - 0.02);
  build.shape(set.hangar.sideDoor, new THREE.BoxGeometry(0.94, 1.93, 0.07), paints.crate2, 0.47, 0.97, 0);
  build.shape(set.hangar.sideDoor, new THREE.SphereGeometry(0.04, 8, 6), paints.metal, 0.82, 0.95, 0.06);
  // End walls: solid at the back, the big door's frame at the front.
  build.shape(inside, new THREE.BoxGeometry(WALL_THICKNESS, WALL_HEIGHT, HALF_DEPTH * 2), paints.shell, BACK_X, WALL_HEIGHT / 2, 0);
  for (const side of [-1, 1]) build.shape(inside, new THREE.BoxGeometry(WALL_THICKNESS, WALL_HEIGHT, HALF_DEPTH - 1.7), paints.shell, FRONT_X, WALL_HEIGHT / 2, (side * (HALF_DEPTH + 1.7)) / 2);
  build.shape(inside, new THREE.BoxGeometry(WALL_THICKNESS, 0.2, 3.4), paints.shell, FRONT_X, WALL_HEIGHT - 0.1, 0);
}

/** The arched roof with its ribs and half-round ends, the front wall that lifts away, and the big rolling door. */
function roofFrontAndBigDoor(build, set, inside) {
  const { paints } = build;
  const roof = new THREE.CylinderGeometry(HALF_DEPTH, HALF_DEPTH, FRONT_X - BACK_X, 32, 1, true, 0, Math.PI).rotateZ(Math.PI / 2);
  build.shape(inside, roof, build.paint('#e9e4dc', { roughness: 0.55, side: THREE.DoubleSide }), MIDDLE_X, WALL_HEIGHT, 0, roofHeight);
  for (let rib = 0; rib <= 6; rib++) {
    build.shape(inside, new THREE.TorusGeometry(HALF_DEPTH + 0.02, 0.05, 6, 24, Math.PI).rotateY(Math.PI / 2), paints.rib, BACK_X + ((FRONT_X - BACK_X) * rib) / 6, WALL_HEIGHT, 0, roofHeight);
  }
  const end = new THREE.CircleGeometry(HALF_DEPTH, 32, 0, Math.PI).rotateY(Math.PI / 2);
  for (const x of [BACK_X, FRONT_X]) build.shape(inside, end, paints.shell, x, WALL_HEIGHT, 0, roofHeight);
  // The front wall: there for every shot outside, lifted away for the shots inside.
  set.hangar.front = build.group(inside);
  wall(build, set.hangar.front, BACK_X, FRONT_X, 0, WALL_HEIGHT, HALF_DEPTH);
  for (let window = 0; window < 3; window++) build.shape(set.hangar.front, new THREE.BoxGeometry(0.9, 0.5, 0.05), paints.dark, -11 + window * 3, 1.7, HALF_DEPTH + 0.09);
  build.shape(set.hangar.front, new THREE.BoxGeometry(FRONT_X - BACK_X, 0.22, 0.06), paints.orange, MIDDLE_X, 0.9, HALF_DEPTH + 0.1);
  // The big door: slats that roll up into a box above the opening.
  build.shape(inside, new THREE.BoxGeometry(0.5, 0.42, 3.6), paints.dark, FRONT_X + 0.2, 2.3, 0);
  set.hangar.bigDoor = build.group(inside, FRONT_X + 0.05, 0, 0);
  for (let slat = 0; slat < 8; slat++) build.shape(set.hangar.bigDoor, new THREE.BoxGeometry(0.08, 0.27, 3.36), slat % 2 ? paints.metal : paints.rib, 0, 0.15 + slat * 0.29, 0);
  set.hangar.bigGlow = build.shape(inside, new THREE.PlaneGeometry(3.4, 2.4).rotateY(-Math.PI / 2), paints.glowDoor, FRONT_X + 0.9, 1.2, 0, noShadows);
  set.hangar.bigGlow.visible = false;
}

/** Inside: shelves with crates, more crates, a barrel, a workbench and a tool board. */
function theThingsInside(build, inside) {
  const { paints } = build;
  const shelf = build.group(inside, -12.2, 0, -1.2);
  for (let level = 0; level < 3; level++) build.shape(shelf, new THREE.BoxGeometry(0.5, 0.05, 1.8), paints.metal, 0, 0.4 + level * 0.6, 0);
  for (const side of [-0.6, 0.6]) build.shape(shelf, new THREE.BoxGeometry(0.05, 1.7, 0.05), paints.metal, 0, 0.85, side * 1.45);
  [[0.43, -0.5, paints.crate], [0.43, 0.3, paints.crate2], [1.03, -0.1, paints.crate], [1.63, 0.5, paints.crate2]].forEach(([y, z, paint], number) => build.shape(shelf, roundedBox(0.4, 0.34, 0.5, 0.03, 1), paint, 0, y + 0.17, z, { turned: [0, number * 0.2, 0] }));
  build.shape(inside, roundedBox(0.7, 0.62, 0.7, 0.04, 1), paints.crate, -11.6, 0.31, 1.9, { turned: [0, 0.3, 0] });
  build.shape(inside, roundedBox(0.5, 0.45, 0.5, 0.04, 1), paints.crate2, -11.0, 0.22, 2.3, { turned: [0, -0.2, 0] });
  build.shape(inside, new THREE.CylinderGeometry(0.28, 0.28, 0.8, 16), paints.orange, -4.4, 0.4, -2.3);
  build.shape(inside, new THREE.BoxGeometry(1.6, 0.06, 0.6), paints.metal, -4.9, 0.85, 2.4);
  build.shape(inside, new THREE.BoxGeometry(1.5, 0.8, 0.04), paints.dark, -4.9, 0.42, 2.66);
  const board = build.group(inside, -7.9, 1.25, -HALF_DEPTH + 0.1);
  build.shape(board, new THREE.BoxGeometry(1.1, 0.8, 0.03), paints.crate);
  for (const [x, y, width, height] of [[-0.35, 0.1, 0.06, 0.4], [-0.1, 0.05, 0.05, 0.5], [0.15, 0.12, 0.08, 0.3], [0.38, 0.0, 0.05, 0.45]]) build.shape(board, new THREE.BoxGeometry(width, height, 0.04), paints.dark, x, y, 0.03);
}

/** A spotlight from one place to another (it starts off: the story turns it up). */
function spotlight(inside, colour, reach, angle, softEdge, fading, [fromX, fromY, fromZ], [toX, toY, toZ]) {
  const light = new THREE.SpotLight(colour, 0, reach, angle, softEdge, fading);
  light.position.set(fromX, fromY, fromZ);
  light.target.position.set(toX, toY, toZ);
  inside.add(light, light.target);
  return light;
}

/** Warm pendant lamps, the beam of light through the window with dust in it, and the light through the doors. */
function lampsAndLight(build, set, inside) {
  const { paints } = build;
  const hangar = set.hangar;
  hangar.lamps = [-10.2, -6.6].map((x) => {
    build.shape(inside, new THREE.CylinderGeometry(0.01, 0.01, 1.0, 4), paints.dark, x, 3.15, 0.4);
    build.shape(inside, new THREE.ConeGeometry(0.3, 0.22, 16, 1, true), paints.dark, x, 2.62, 0.4);
    build.shape(inside, new THREE.SphereGeometry(0.08, 10, 8), paints.bulb, x, 2.56, 0.4, { castsAShadow: false });
    const lamp = new THREE.PointLight('#ffc98a', 0, 7, 1.6);
    lamp.position.set(x, 2.45, 0.4);
    inside.add(lamp);
    return lamp;
  });
  hangar.beamMat = build.keep(new THREE.MeshBasicMaterial({ map: build.keep(beamPicture()), color: '#ffc4a0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const beam = new THREE.PlaneGeometry(1.5, 3.6).translate(0, -1.8, 0);
  for (const turn of [0, Math.PI / 2]) build.shape(inside, beam, hangar.beamMat, -6.5, 1.95, -HALF_DEPTH, { ...noShadows, turned: [-1.07, turn, 0] }); // leans in from the window, down onto the rover
  hangar.beamLight = spotlight(inside, '#ffc4a0', 9, 0.32, 0.6, 1.2, [-6.5, 2.2, -HALF_DEPTH - 0.4], [-6.4, 0, 0.6]);
  const random = sameRandomNumbersEveryTime(9);
  const specks = Array.from({ length: 140 }, () => {
    const down = random();
    return [-6.5 + (random() - 0.5) * 1.2, 1.95 - down * 1.7 + (random() - 0.5) * 0.4, -HALF_DEPTH + down * 3.1 + (random() - 0.5) * 0.5];
  });
  const dustShape = new THREE.BufferGeometry();
  dustShape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(specks.flat()), 3));
  hangar.dustTex = build.keep(glowPicture());
  hangar.dust = new THREE.Points(dustShape, build.keep(new THREE.PointsMaterial({ map: hangar.dustTex, size: 0.045, color: '#ffe2c8', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
  inside.add(hangar.dust);
  const [doorX] = PLACES.sideDoor;
  hangar.sideLight = spotlight(inside, '#ffb27a', 9, 0.5, 0.7, 1.4, [doorX, 1.6, -HALF_DEPTH - 0.8], [doorX + 0.4, 0, 0.5]);
  hangar.doorLight = spotlight(inside, '#ffb27a', 16, 0.62, 0.6, 1.2, [FRONT_X + 2.5, 1.7, 0], [-8, 0.2, 0]);
}

export function buildTheHangar(build, set) {
  set.hangar = { root: build.group(set.root) };
  const inside = set.hangar.root;
  floorAndLines(build, inside);
  wallsAndSideDoor(build, set, inside);
  roofFrontAndBigDoor(build, set, inside);
  theThingsInside(build, inside);
  lampsAndLight(build, set, inside);
}

/** The card printer on the back wall: a screen that says READY, then PRINT, a red button, the slot the cards come out of. */
export function buildThePrinter(build, set) {
  const { paints } = build;
  const [x, z] = PLACES.printer;
  const printer = (set.printer = { root: build.group(set.root, x, 0, z + 0.24) });
  build.shape(printer.root, roundedBox(1.0, 0.82, 0.42, 0.08, 2), paints.shell, 0, 1.2, 0);
  build.shape(printer.root, roundedBox(1.02, 0.12, 0.44, 0.03, 1), paints.orange, 0, 1.52, 0);
  printer.screenTex = [screenPicture('READY'), screenPicture('PRINT', '#69d2ff')].map(build.keep);
  printer.screenMat = build.keep(new THREE.MeshBasicMaterial({ map: printer.screenTex[0], toneMapped: false, fog: false }));
  build.shape(printer.root, new THREE.PlaneGeometry(0.46, 0.23), printer.screenMat, -0.16, 1.26, 0.215, { castsAShadow: false });
  printer.button = build.shape(printer.root, new THREE.CylinderGeometry(0.075, 0.08, 0.06, 20), build.paint('#ff5a3c', { emissive: '#ff3b1f', emissiveIntensity: 0.6, roughness: 0.3 }), 0.3, 1.26, 0.22, { turned: [Math.PI / 2, 0, 0] });
  build.shape(printer.root, roundedBox(0.62, 0.05, 0.08, 0.02, 1), paints.dark, 0, 0.92, 0.2); // the slot
  build.shape(printer.root, new THREE.BoxGeometry(0.66, 0.03, 0.3), paints.metal, 0, 0.82, 0.32); // the tray
  printer.light = new THREE.PointLight('#69d2ff', 0, 2.4, 2);
  printer.light.position.set(0, 1.0, 0.6);
  printer.root.add(printer.light);
  printer.slot = [x, 0.93, z + 0.48]; // where the cards come out, on the plot
}
