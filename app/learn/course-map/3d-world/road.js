// The road of the 3D journey world: a paved highway that comes in from far away, winds past every
// city and leaves again, each city's loop road, raised kerbs on both sides, sand blown over them,
// dust and a soft shadow along the edges.
//
// `kit` is what every part of the world is built with (app/learn/course-map/3d-world/world.js):
//   { scene, materials, layout, put(shape, material, x, y, z), keepTexture(texture) }

import * as THREE from '../../../../outside-libraries/three.js';
import { ROAD_HALF_WIDTH as HALF, COLOURS } from './look.js';
import { pavingTexture, fadeTexture, driftTexture } from './surface-pictures.js';
import { pointsAlong, pointsOnTheLine, stripAlongTheRoad, wallAlongTheRoad } from './road-shapes.js';

const KERB_WIDTH = 0.26;
const CLEAR_OF_THE_JUNCTION = 2.4; // metres where a loop road meets the highway, with no kerb

/** The highway's line: in from far off, through the route, and out again. */
function theHighwayLine(route) {
  const [startX, startZ] = route[0] || [0, 0];
  const [endX, endZ] = route.at(-1) || [0, 0];
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(startX - 55, 0, startZ - 7), new THREE.Vector3(startX - 16, 0, startZ - 1),
    ...route.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    new THREE.Vector3(endX + 16, 0, endZ + 1), new THREE.Vector3(endX + 55, 0, endZ + 7),
  ], false, 'centripetal');
}

/** Where along the road (0 to 1) each pad sits, so the rover can drive from one to another. */
const placesOfThePads = (pads, road) => pads.map((pad) => {
  let closest = 0;
  let closestDistance = Infinity;
  road.forEach((point, place) => {
    const distance = (point.x - pad.x) ** 2 + (point.z - pad.z) ** 2;
    if (distance < closestDistance) [closestDistance, closest] = [distance, place / (road.length - 1)];
  });
  return closest;
});

/** The see-through materials laid along the road's edges. */
function addTheEdgeMaterials(kit) {
  const fade = kit.keepTexture(fadeTexture());
  const drift = kit.keepTexture(driftTexture());
  const onTop = (order) => ({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: order });
  kit.materials.edgeShadow = new THREE.MeshBasicMaterial({ color: '#5a3d22', alphaMap: fade, opacity: 0.22, ...onTop(-2) });
  kit.materials.drift = new THREE.MeshStandardMaterial({ color: COLOURS.sandLight, alphaMap: drift, roughness: 1, ...onTop(-2) });
  kit.materials.dust = new THREE.MeshBasicMaterial({ color: '#f4e4cc', alphaMap: fade, opacity: 0.35, ...onTop(-1) });
  kit.materials.track = new THREE.MeshBasicMaterial({ color: '#7a5634', opacity: 0.1, ...onTop(-2) });
}

/** A raised kerb on one side (its top and both faces), sand drifted over it, dust and a soft shadow beside it. */
function addAKerb(kit, road, side) {
  const { put, materials } = kit;
  const inner = side * HALF;
  const outer = side * (HALF + KERB_WIDTH);
  const flat = (piece) => {
    piece.castShadow = piece.receiveShadow = false;
    return piece;
  };
  put(stripAlongTheRoad(road, Math.min(inner, outer), Math.max(inner, outer), 0.22), materials.curb).castShadow = false;
  put(wallAlongTheRoad(road, inner, 0.05, 0.22), materials.curbWall).castShadow = false;
  put(wallAlongTheRoad(road, outer, -0.05, 0.22), materials.curbWall).castShadow = false;
  flat(put(stripAlongTheRoad(road, side * (HALF + 0.02), outer, 0.226, 7), materials.drift)); // heavier on the outer edge
  flat(put(stripAlongTheRoad(road, side * (HALF + KERB_WIDTH + 0.15), side * (HALF + KERB_WIDTH + 1.6), 0.015, 1), materials.dust));
  flat(put(stripAlongTheRoad(road, outer, side * (HALF + KERB_WIDTH + 0.9), 0.02, 1), materials.edgeShadow));
}

/**
 * Build the road. Gives back { line, length, road, roadSampled, padPlaces }: `road` is the
 * highway's points (app/learn/course-map/3d-world/road-shapes.js), `roadSampled` every fourth one (for quick
 * distance checks), `padPlaces` where along the line (0 to 1) each pad is.
 */
export function buildTheRoad(kit) {
  const { layout, materials, put } = kit;
  const line = theHighwayLine(layout.route);
  const length = line.getLength();
  const road = pointsOnTheLine(line, 60);
  materials.road = new THREE.MeshStandardMaterial({ map: kit.keepTexture(pavingTexture()), roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -1 });
  const loops = layout.cities.map((city) => pointsAlong(city.front));
  for (const stretch of [road, ...loops]) put(stripAlongTheRoad(stretch, -HALF, HALF, stretch === road ? 0.05 : 0.048, HALF * 2), materials.road).castShadow = false;
  addTheEdgeMaterials(kit);
  // A loop's kerbs stop short of where it meets the highway.
  const kerbed = [road, ...loops.map((loop) => loop.filter((point) => point.along > CLEAR_OF_THE_JUNCTION && point.along < loop.at(-1).along - CLEAR_OF_THE_JUNCTION))];
  for (const stretch of kerbed) for (const side of [-1, 1]) addAKerb(kit, stretch, side);
  return { line, length, road, roadSampled: road.filter((point, place) => place % 4 === 0), padPlaces: placesOfThePads(layout.pads, road) };
}

/** How far a spot is from the middle of the road (metres), checked against every fourth point. */
export function distanceFromTheRoad(roadSampled, x, z) {
  let closest = Infinity;
  for (const point of roadSampled) closest = Math.min(closest, (point.x - x) ** 2 + (point.z - z) ** 2);
  return Math.sqrt(closest);
}
