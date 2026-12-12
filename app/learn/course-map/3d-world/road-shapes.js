// Shapes that follow a road in the 3D journey world, and the step that joins many small shapes
// into a few big ones.
//
// A road is a list of points along its middle: { x, z, acrossX, acrossZ, along }, where
// (acrossX, acrossZ) points sideways across the road and `along` is metres from the start.
//
//   pointsAlong(corners)              points every 35 cm along a smooth line through [x, z] corners
//   stripAlongTheRoad(road, from, to, height)   a flat strip between two sideways distances
//   wallAlongTheRoad(road, side, bottom, top)   an upright strip at one sideways distance (a kerb's face)
//   joinByMaterial(group)             one shape per material in place of hundreds (far quicker to draw)

import * as THREE from '../../../../outside-libraries/three.js';
import { joinShapes } from './rounded-shapes.js';

const SPACING = 0.35; // metres between points

/** Points along a smooth line through [x, z] corners. */
export function pointsAlong(corners, { fewest = 8 } = {}) {
  const line = new THREE.CatmullRomCurve3(corners.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  return pointsOnTheLine(line, fewest);
}

/** Points along a three.js line, with which way is sideways at each. */
export function pointsOnTheLine(line, fewest = 8) {
  const length = line.getLength();
  const count = Math.max(fewest, Math.round(length / SPACING));
  const points = [];
  for (let step = 0; step <= count; step++) {
    const share = step / count;
    const spot = line.getPointAt(share);
    const ahead = line.getTangentAt(share);
    points.push({ x: spot.x, z: spot.z, acrossX: -ahead.z, acrossZ: ahead.x, along: share * length });
  }
  return points;
}

function shapeFrom(corners, { textureSpots = null, triangles }) {
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  if (textureSpots) shape.setAttribute('uv', new THREE.Float32BufferAttribute(textureSpots, 2));
  shape.setIndex(triangles);
  shape.computeVertexNormals();
  return shape;
}

/** A flat strip at `height` between two sideways distances from the middle (metres). A picture on it repeats every `repeatEvery` metres along. */
export function stripAlongTheRoad(road, from, to, height, repeatEvery = 1) {
  const corners = [];
  const textureSpots = [];
  const triangles = [];
  road.forEach((point, place) => {
    corners.push(point.x + point.acrossX * from, height, point.z + point.acrossZ * from, point.x + point.acrossX * to, height, point.z + point.acrossZ * to);
    textureSpots.push(0, point.along / repeatEvery, 1, point.along / repeatEvery);
    if (place) {
      const corner = place * 2;
      triangles.push(corner - 2, corner - 1, corner, corner - 1, corner + 1, corner); // counter-clockwise from above, so the strip faces up
    }
  });
  return shapeFrom(corners, { textureSpots, triangles });
}

/** An upright strip at one sideways distance, from height `bottom` to `top` (a kerb's face). */
export function wallAlongTheRoad(road, side, bottom, top) {
  const corners = [];
  const triangles = [];
  road.forEach((point, place) => {
    const x = point.x + point.acrossX * side;
    const z = point.z + point.acrossZ * side;
    corners.push(x, bottom, z, x, top, z);
    if (place) {
      const corner = place * 2;
      triangles.push(corner - 2, corner, corner - 1, corner - 1, corner, corner + 1);
    }
  });
  return shapeFrom(corners, { triangles });
}

/** Sort a group's shapes by material (and by shadow and drawing order), each with its position baked in. */
function sortByMaterial(group) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  const pieces = [];
  group.traverse((thing) => thing.isMesh && pieces.push(thing)); // groups inside groups too
  for (const piece of pieces) {
    const key = `${piece.material.uuid}|${piece.castShadow}|${piece.renderOrder}`;
    if (!buckets.has(key)) buckets.set(key, { material: piece.material, castsAShadow: piece.castShadow, order: piece.renderOrder, shapes: [] });
    const shape = piece.geometry.index ? piece.geometry.toNonIndexed() : piece.geometry.clone();
    shape.applyMatrix4(piece.matrixWorld);
    buckets.get(key).shapes.push(shape);
    piece.removeFromParent();
  }
  return buckets.values();
}

/**
 * Join a group's shapes into one per material. Hundreds of small buildings become a handful of
 * shapes to draw, which makes the first picture and every one after it cheaper.
 * Gives back the new shapes (the old ones are thrown away).
 */
export function joinByMaterial(group) {
  const made = [];
  for (const { material, castsAShadow, order, shapes } of sortByMaterial(group)) {
    const joined = joinShapes(shapes);
    const piece = new THREE.Mesh(joined, material);
    piece.castShadow = castsAShadow;
    piece.receiveShadow = true;
    piece.renderOrder = order;
    group.add(piece);
    made.push(joined);
  }
  return made;
}
