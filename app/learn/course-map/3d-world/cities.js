// The cities of the 3D journey world: one raised platform per chapter with its loop road on top,
// a gate over the exit (the chapter's checkpoint), and the chapter's buildings on the platform
// (./buildings.js). Tall buildings stand on the side away from the camera, so they never hide a
// pad; the camera side gets only low pieces.

import * as THREE from '../../../../outside-libraries/three.js';
import { giveTheBrowserAMoment } from '../../../shared/browser-words.js';
import { ROAD_HALF_WIDTH as HALF, CITY_CORNER_RADIUS, chapterColours } from './look.js';
import { roundedBox } from './rounded-shapes.js';

/** A rounded rectangle, `halfWidth` by `halfDepth`, as a flat outline. */
function roundedRectangle(halfWidth, halfDepth, radius) {
  const outline = new THREE.Shape();
  outline.moveTo(-halfWidth + radius, -halfDepth);
  outline.lineTo(halfWidth - radius, -halfDepth);
  outline.quadraticCurveTo(halfWidth, -halfDepth, halfWidth, -halfDepth + radius);
  outline.lineTo(halfWidth, halfDepth - radius);
  outline.quadraticCurveTo(halfWidth, halfDepth, halfWidth - radius, halfDepth);
  outline.lineTo(-halfWidth + radius, halfDepth);
  outline.quadraticCurveTo(-halfWidth, halfDepth, -halfWidth, halfDepth - radius);
  outline.lineTo(-halfWidth, -halfDepth + radius);
  outline.quadraticCurveTo(-halfWidth, -halfDepth, -halfWidth + radius, -halfDepth);
  return outline;
}

/** The platform: a pale top slab over a darker layer, standing up out of the dipped sand. */
function buildThePlatform(kit, city) {
  const slab = (grow, thickness, bevel) => new THREE.ExtrudeGeometry(roundedRectangle(city.halfW + grow, city.halfD + grow, CITY_CORNER_RADIUS + grow), { depth: thickness, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 20 }).rotateX(-Math.PI / 2);
  const top = kit.keepShape(slab(0, 0.7, 0.12).translate(city.cx, -0.83, city.cz));
  const below = kit.keepShape(slab(0.3, 1.1, 0.15).translate(city.cx, -2.1, city.cz));
  const plate = new THREE.Mesh(top, [kit.materials.plateTop, kit.materials.padSide]);
  const base = new THREE.Mesh(below, [kit.materials.plateLow, kit.materials.plateLow]);
  plate.receiveShadow = base.receiveShadow = plate.castShadow = base.castShadow = true;
  kit.scene.add(plate, base);
}

/** The gate over the exit road: two pillars and an arch in the chapter's colour, with lamps. */
function buildTheGate(build, kit, city, colour) {
  const { x, z } = city.gate;
  const halfGap = HALF + 0.75;
  for (const side of [-1, 1]) build.at(roundedBox(0.7, 2.6, 0.7, 0.14), kit.materials.white, x + side * halfGap, 0, z);
  build.at(new THREE.TorusGeometry(halfGap, 0.32, 12, 32, Math.PI), colour, x, 2.6, z);
  for (let lamp = 0; lamp < 5; lamp++) {
    const angle = ((lamp + 0.5) / 5) * Math.PI;
    build.at(new THREE.SphereGeometry(0.11, 10, 8), kit.materials.gateLamp, x + Math.cos(angle) * halfGap, 2.6 + Math.sin(angle) * halfGap, z + 0.32);
  }
}

/** Spots along a city, every `every` metres, from `margin` inside each end of its loop. */
const spotsAlong = (city, margin, every) => {
  const spots = [];
  for (let x = city.cx - city.A + margin; x <= city.cx + city.A - margin + 1e-6; x += every) spots.push(x);
  return spots;
};

/** The camera side: a row of low pieces in the chapter's look, so the platform never looks bare. */
function buildTheLowRow(build, kit, city, kind, colour) {
  const nearZ = city.cz + city.B + 5;
  spotsAlong(city, 2.5, 5.5).forEach((x, place) => {
    const z = nearZ + (place % 2) * 1.2;
    const solar = () => build.solarPanels(x - 1, z - 1, 2);
    const yard = () => build.supplyYard(x, z, colour);
    const circle = (radius) => () => build.landingCircle(x, z, radius, kit.materials.paintWhite);
    if (kind === 0) [solar, yard, circle(1.6)][place % 3]();
    else if (kind === 1) [circle(1.8), yard, solar][place % 3]();
    else build.plaza(x, z, colour);
  });
}

/** The chapter's own buildings: in the middle, at both sides, and the tall row behind the loop. */
function buildTheChapterBuildings(build, kit, city, kind, colour, random) {
  const behind = city.cz - city.B - 6;
  const left = [city.cx - city.A - 5.6, city.cz];
  const right = [city.cx + city.A + 5.6, city.cz];
  const row = spotsAlong(city, 3, 4.6);
  if (kind === 0) {
    const scenesBehind = city.side < 0; // chapter 1 keeps its back for the lesson scenes
    build.greenhouse(city.cx, city.cz, 2.2);
    build.habitat(left[0], scenesBehind ? city.cz + city.B + 1 : left[1], 2.1, 1, colour);
    const rightZ = scenesBehind ? city.cz + city.B + 2 : right[1]; // with the scenes behind, these move forward, clear of scene 4
    build.habitat(right[0], rightZ - 1.5, 1.5, 1, colour);
    build.dish(right[0] + 0.5, rightZ + 3.5, 1.2);
    if (!scenesBehind) row.forEach((x, place) => (place % 2 ? build.greenhouse(x, behind, 1.6) : build.habitat(x, behind, 1.8, 1, colour)));
  } else if (kind === 1) {
    build.landingCircle(city.cx, city.cz, 2.4, kit.materials.paintWhite);
    build.supplyYard(city.cx + 3.2, city.cz + 0.6, colour);
    build.bunker(...left, 1, colour);
    build.fuelTank(...right, colour);
    // The rocket in the middle of the tall row, fuel tanks and a radio tower either side.
    build.launchPad(city.cx, behind - 0.5, colour);
    build.radioTower(row[0], behind, 6);
    build.fuelTank(row[1] ?? city.cx - 4.5, behind, colour);
    build.fuelTank(row.at(-1), behind, colour);
  } else {
    build.plaza(city.cx, city.cz, colour);
    row.forEach((x, place) => build.tower(x, behind + (place % 2) * 0.8, 3.5 + random() * 5, colour));
    build.tower(...left, 6, colour);
    build.tower(...right, 4.5, colour);
  }
}

/** Build every city, one each moment so the page stays free. Each platform is added to `taken`. */
export async function buildTheCities(kit, build, { taken, random }) {
  for (const city of kit.layout.cities) {
    await giveTheBrowserAMoment();
    const kind = city.index % 3;
    const colour = chapterColours(kit.materials)[kind];
    buildThePlatform(kit, city);
    taken.push({ x: city.cx, z: city.cz, radius: Math.hypot(city.halfW, city.halfD) * 0.92 });
    buildTheGate(build, kit, city, colour);
    buildTheLowRow(build, kit, city, kind, colour);
    buildTheChapterBuildings(build, kit, city, kind, colour, random);
  }
}
