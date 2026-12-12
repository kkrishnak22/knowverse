// What is scattered over the 3D journey world: small lights along the road, craters, marker flags
// and supply drums in the chapter colours, gravel, rocks in clusters, and the soft dark ovals that
// make everything sit on the ground. Each kind is one "instanced" shape (drawn many times at
// once), so thousands of stones cost almost nothing. None lands on the road or on a building.
//
// `taken` lists the spots buildings stand on: { x, z, radius }.

import * as THREE from '../../../../outside-libraries/three.js';
import { giveTheBrowserAMoment } from '../../../shared/browser-words.js';
import { COLOURS, ROAD_HALF_WIDTH as HALF, PAD_RADIUS, CHAPTER_EDGE, chapterColours } from './look.js';
import { softShadowTexture } from './surface-pictures.js';
import { distanceFromTheRoad } from './road.js';
import { roundedBox, roundedCylinder } from './rounded-shapes.js';

const at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
const placed = (x, y, z, turn, scale) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...scale));
const clearOfBuildings = (taken, x, z, room = 0) => taken.every((spot) => (spot.x - x) ** 2 + (spot.z - z) ** 2 > (spot.radius + room) ** 2);

/** Many copies of one shape, at the given places. */
function manyOf(kit, shape, material, places, { shadows = true } = {}) {
  const copies = new THREE.InstancedMesh(kit.keepShape(shape), material, places.length);
  places.forEach((place, number) => copies.setMatrixAt(number, place));
  copies.castShadow = shadows;
  copies.receiveShadow = true;
  kit.scene.add(copies);
  return copies;
}

/** Small lights along both edges of the road, taking turns side to side, clear of the pads. */
function roadLights(kit, { road, length }) {
  const spots = [];
  for (let along = 3, count = 0; along < length - 3; along += 5.5, count++) {
    const point = road[Math.round((along / length) * (road.length - 1))];
    if (kit.layout.pads.some((pad) => (pad.x - point.x) ** 2 + (pad.z - point.z) ** 2 < (PAD_RADIUS + 1.4) ** 2)) continue;
    const side = (count % 2 ? 1 : -1) * (HALF + 0.55);
    spots.push([point.x + point.acrossX * side, point.z + point.acrossZ * side]);
  }
  manyOf(kit, new THREE.CylinderGeometry(0.09, 0.12, 0.7, 10), kit.materials.white, spots.map(([x, z]) => at(x, 0.35, z)));
  manyOf(kit, new THREE.SphereGeometry(0.13, 12, 8), kit.materials.lamp, spots.map(([x, z]) => at(x, 0.78, z)), { shadows: false });
}

/** Craters: a raised rim with a darker floor. */
function craters(kit, { roadSampled, taken, random }) {
  const bounds = kit.layout.bounds;
  const spots = [];
  for (let tries = 0; tries < 300 && spots.length < 40; tries++) {
    const x = bounds.x0 - 20 + random() * (bounds.x1 - bounds.x0 + 40);
    const z = -40 + random() * 80;
    const size = 0.8 + random() ** 2 * 2.6;
    if (distanceFromTheRoad(roadSampled, x, z) < HALF + 3 + size * 1.4 || !clearOfBuildings(taken, x, z, size * 1.4)) continue;
    spots.push([x, z, size]);
  }
  const rim = new THREE.LatheGeometry([[0, -0.02], [0.72, -0.05], [0.9, 0.06], [1.02, 0.1], [1.25, 0], [1.4, -0.03]].map(([out, up]) => new THREE.Vector2(out, up)), 28);
  // The rims take the ground's colour from their corners: give them the sand's.
  const sand = new THREE.Color(COLOURS.sand);
  const colours = new Float32Array(rim.attributes.position.count * 3);
  for (let place = 0; place < colours.length; place += 3) colours.set([sand.r, sand.g, sand.b], place);
  rim.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  manyOf(kit, rim, kit.materials.ground, spots.map(([x, z, size]) => placed(x, 0, z, [0, 0, 0], [size, size * 0.8, size])), { shadows: false });
  manyOf(kit, new THREE.CircleGeometry(0.85, 24).rotateX(-Math.PI / 2), kit.materials.craterFloor, spots.map(([x, z, size]) => placed(x, -0.01, z, [0, 0, 0], [size, 1, size])), { shadows: false });
}

/** The chapter a spot belongs to (past either end of the road: the nearest end chapter). */
function chapterAt(zones, x) {
  const place = zones.findIndex((zone) => x >= zone.x0 - CHAPTER_EDGE && x <= zone.x1 + CHAPTER_EDGE);
  return place >= 0 ? place : x > zones.at(-1).x1 ? zones.length - 1 : 0;
}

/** A spot just outside each big building (a yard of its own), clear of the road and other buildings. */
function yardSpots({ roadSampled, taken, random }) {
  const spots = [];
  for (const building of taken) {
    if (building.radius < 4) continue; // small fillers get no yard
    for (let tries = 0; tries < 6; tries++) {
      const angle = random() * Math.PI * 2;
      const x = building.x + Math.cos(angle) * (building.radius + 0.6);
      const z = building.z + Math.sin(angle) * (building.radius + 0.6);
      if (distanceFromTheRoad(roadSampled, x, z) < HALF + 2.2) continue;
      if (!taken.every((other) => other === building || (other.x - x) ** 2 + (other.z - z) ** 2 > other.radius ** 2)) continue;
      spots.push([x, z]);
      break;
    }
  }
  return spots;
}

/** Marker flags in the chapter colour and pairs of supply drums, in the yards. */
function flagsAndDrums(kit, found, softShadow) {
  const spots = yardSpots(found);
  const colourAt = (x) => chapterColours(kit.materials)[chapterAt(kit.layout.zones, x) % 3].color;
  const flagPlaces = spots.map(([x, z]) => placed(x - 0.55, 0, z - 0.3, [0, found.random() * 6.28, 0], [1, 1, 1]));
  manyOf(kit, roundedCylinder(0.035, 0.04, 1.6, 0.015, 6), kit.materials.metal, flagPlaces);
  const cloths = manyOf(kit, roundedBox(0.55, 0.32, 0.03, 0.012, 1).translate(0.3, 1.2, 0), kit.materials.white, flagPlaces);
  spots.forEach(([x, z], number) => {
    cloths.setColorAt(number, colourAt(x - 0.55));
    softShadow(x - 0.55, z - 0.3, 0.5, 0.5, 0.8);
  });
  const drums = manyOf(kit, roundedCylinder(0.28, 0.28, 0.7, 0.05, 12), kit.materials.white, spots.flatMap(([x, z]) => [at(x, 0, z), at(x + 0.62, 0, z + 0.18)]));
  spots.forEach(([x, z], number) => {
    drums.setColorAt(number * 2, colourAt(x));
    drums.setColorAt(number * 2 + 1, new THREE.Color('#ffffff'));
    softShadow(x + 0.3, z + 0.1, 0.9, 0.6, 0.9);
  });
}

/** Many tiny stones across the sand (no shadows: cheap). */
function gravel(kit, { roadSampled, random }) {
  const bounds = kit.layout.bounds;
  const places = [];
  for (let tries = 0; tries < 3000 && places.length < 900; tries++) {
    const x = bounds.x0 - 20 + random() * (bounds.x1 - bounds.x0 + 40);
    const z = -30 + random() * 60;
    if (distanceFromTheRoad(roadSampled, x, z) < HALF + 0.6) continue;
    const size = 0.5 + random() * 1.4;
    places.push(placed(x, 0.02, z, [random() * 3, random() * 3, random() * 3], [size, size * 0.6, size]));
  }
  manyOf(kit, new THREE.IcosahedronGeometry(0.12, 0), kit.materials.rock, places, { shadows: false });
}

/** Rocks in natural clusters: most in the band the camera sees (within about 26 m of the road), a few further out. */
function rocks(kit, { roadSampled, taken, random }) {
  const bounds = kit.layout.bounds;
  const places = [];
  const most = 852;
  for (let tries = 0; tries < 1400 && places.length < most; tries++) {
    const x = bounds.x0 - 24 + random() * (bounds.x1 - bounds.x0 + 48);
    const z = random() < 0.65 ? -26 + random() * 52 : -44 + random() * 88;
    if (distanceFromTheRoad(roadSampled, x, z) <= HALF + 3.5 || !clearOfBuildings(taken, x, z)) continue;
    const inTheCluster = 3 + Math.floor(random() * 6);
    for (let rock = 0; rock < inTheCluster && places.length < most + 8; rock++) {
      const size = rock === 0 ? 0.9 + random() * 0.9 : 0.2 + random() ** 2 * 0.7;
      places.push(placed(x + (random() - 0.5) * 3, size * 0.18, z + (random() - 0.5) * 3, [random() * 3, random() * 3, random() * 3], [size, size * 0.7, size]));
    }
  }
  manyOf(kit, new THREE.DodecahedronGeometry(0.5, 0), kit.materials.rock, places);
}

/** The soft dark ovals under pads and buildings (contact shading). */
function softShadows(kit, shadows) {
  kit.materials.softShadow = new THREE.MeshBasicMaterial({ map: kit.keepTexture(softShadowTexture()), color: '#3b2614', transparent: true, opacity: 0.56, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  for (const pad of kit.layout.pads) shadows.push({ x: pad.x, z: pad.z, acrossX: PAD_RADIUS + 0.8, acrossZ: PAD_RADIUS + 0.8, strength: 1 });
  const ovals = manyOf(kit, new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), kit.materials.softShadow,
    shadows.map((oval) => placed(oval.x, 0.03, oval.z, [0, 0, 0], [oval.acrossX * oval.strength, 1, oval.acrossZ * oval.strength])), { shadows: false });
  ovals.receiveShadow = false;
  ovals.renderOrder = 1;
}

/**
 * Scatter everything, a moment at a time. `found` is { road, roadSampled, length, taken, random };
 * `shadows` the soft shadows asked for so far, each { x, z, acrossX, acrossZ, strength }.
 */
export async function scatterOverTheSand(kit, found, shadows) {
  const softShadow = (x, z, acrossX, acrossZ = acrossX, strength = 1) => shadows.push({ x, z, acrossX, acrossZ, strength });
  await giveTheBrowserAMoment();
  roadLights(kit, found);
  await giveTheBrowserAMoment();
  craters(kit, found);
  flagsAndDrums(kit, found, softShadow);
  await giveTheBrowserAMoment();
  gravel(kit, found);
  softShadows(kit, shadows);
  await giveTheBrowserAMoment();
  rocks(kit, found);
}
