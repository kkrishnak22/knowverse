// The ground of the 3D journey world: soft sand dunes, flat beside the road, dipping around each
// city so its platform stands up (the highway stays up on a causeway). Each chapter's sand has
// its own tint, blended where chapters meet, with lighter and darker patches over it.

import * as THREE from '../../../../outside-libraries/three.js';
import { createNoise, smoothstep } from '../../../shared/landscape-noise.js';
import { COLOURS, ROAD_HALF_WIDTH as HALF, CITY_CORNER_RADIUS } from './look.js';
import { sandTexture } from './surface-pictures.js';
import { distanceFromTheRoad } from './road.js';

const DEPTH = 240; // metres, front to back
const SPACING = 1.6; // metres between the ground's corners
const CHAPTER_TINTS = [new THREE.Color('#e0b496'), new THREE.Color('#cbc6c0'), new THREE.Color('#ece5dc')];

/** The tint of the sand at x: each chapter's own, blended near where two meet (null far from every chapter). */
function tintAt(zones, x) {
  let weightSoFar = 0;
  const tint = new THREE.Color(0, 0, 0);
  zones.forEach((zone, place) => {
    const middle = (zone.x0 + zone.x1) / 2;
    const half = (zone.x1 - zone.x0) / 2 + 8;
    const weight = Math.max(0, 1 - Math.abs(x - middle) / (half + 10)) ** 2;
    if (weight <= 0) return;
    const colour = CHAPTER_TINTS[place % 3];
    tint.r += colour.r * weight;
    tint.g += colour.g * weight;
    tint.b += colour.b * weight;
    weightSoFar += weight;
  });
  return weightSoFar > 0 ? tint.multiplyScalar(1 / weightSoFar) : null;
}

/** How far outside the nearest city platform a spot is (less than 0 inside), the platform being a rounded rectangle. */
function distanceOutsideACity(cities, x, z) {
  let closest = Infinity;
  for (const city of cities) {
    const acrossX = Math.abs(x - city.cx) - (city.halfW - CITY_CORNER_RADIUS);
    const acrossZ = Math.abs(z - city.cz) - (city.halfD - CITY_CORNER_RADIUS);
    closest = Math.min(closest, Math.hypot(Math.max(acrossX, 0), Math.max(acrossZ, 0)) + Math.min(Math.max(acrossX, acrossZ), 0) - CITY_CORNER_RADIUS);
  }
  return closest;
}

/** How high the ground is at a spot, and how dune-like (for its colour). */
function heightAt(noise, cities, roadSampled, x, z) {
  const fromTheRoad = distanceFromTheRoad(roadSampled, x, z);
  const dune = noise.fbm2(x * 0.03, z * 0.045, 4) * 3.2 + noise.fbm2(x * 0.15, z * 0.15, 3) * 0.3;
  const flatness = smoothstep(HALF + 1, HALF + 9, fromTheRoad);
  const fromACity = distanceOutsideACity(cities, x, z);
  const dip = 1 - smoothstep(0.4, 10, fromACity);
  const causeway = 1 - smoothstep(HALF + 0.8, HALF + 4, fromTheRoad);
  const natural = (dune + 0.6) * flatness - 0.02;
  return { height: fromACity < 0 ? -0.4 : natural + (-1.6 - natural) * dip * (1 - causeway), dune, flatness };
}

/** Build the ground. */
export function buildTheGround(kit, { roadSampled }) {
  const { layout, materials, put } = kit;
  const bounds = layout.bounds;
  const noise = createNoise(11);
  const width = bounds.x1 - bounds.x0 + 200;
  const ground = new THREE.PlaneGeometry(width, DEPTH, Math.round(width / SPACING), Math.round(DEPTH / SPACING)).rotateX(-Math.PI / 2);
  ground.translate((bounds.x0 + bounds.x1) / 2, 0, 0);
  const corners = ground.attributes.position;
  const colours = new Float32Array(corners.count * 3);
  const sand = new THREE.Color(COLOURS.sand);
  const light = new THREE.Color(COLOURS.sandLight);
  const dark = new THREE.Color(COLOURS.sandDark);
  const colour = new THREE.Color();
  for (let corner = 0; corner < corners.count; corner++) {
    const x = corners.getX(corner);
    const z = corners.getZ(corner);
    const { height, dune, flatness } = heightAt(noise, layout.cities, roadSampled, x, z);
    corners.setY(corner, height);
    const lightness = noise.fbm2(x * 0.08 + 40, z * 0.08, 3) * 0.5 + 0.5;
    const darkField = smoothstep(0.1, 0.45, noise.fbm2(x * 0.03 - 70, z * 0.045 + 15, 3)); // broad darker fields
    colour.copy(sand);
    const tint = tintAt(layout.zones, x);
    if (tint) colour.lerp(tint, 0.45);
    colour.lerp(light, lightness * 0.6).lerp(dark, Math.min(0.55, Math.max(0, -dune) * 0.2 + darkField * 0.42) * flatness);
    colours.set([colour.r, colour.g, colour.b], corner * 3);
  }
  ground.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  ground.computeVertexNormals();
  const grain = kit.keepTexture(sandTexture());
  grain.repeat.set(width / 7, DEPTH / 7);
  materials.ground = new THREE.MeshStandardMaterial({ vertexColors: true, map: grain, roughness: 0.96 });
  put(ground, materials.ground).castShadow = false;
}
