// Our own shape kit for the 3D map: the soft, rounded forms that make a stylised world read as
// crafted rather than blocky (every edge catches a little light). Shapes only, no paint, so a
// scene can join everything that shares a paint into one shape to draw.
//
//   roundedBox(width, height, depth, roundness)          a box with rounded edges and corners
//   roundedCylinder(topRadius, bottomRadius, height, roundness)   a cylinder with rounded rims
//   dome(radius, lip)                                     a half dome on a rounded lip ring
//   latticeMast(width, height, step, bar)                 an open mast: four posts and cross bars
//   joinShapes(shapes)                                    many shapes as one
//
// All of them stand on y = 0, centred on x and z, so callers place them by their footprint.

import * as THREE from '../../../../outside-libraries/three.js';

/** A box whose edges and corners are rounded by `roundness` (a few flat steps: crisp and cheap). */
export function roundedBox(width, height, depth, roundness = 0.08, steps = 2) {
  roundness = Math.max(0.001, Math.min(roundness, width / 2 - 0.001, height / 2 - 0.001, depth / 2 - 0.001));
  const [halfInnerWidth, halfInnerDepth] = [width / 2 - roundness, depth / 2 - roundness];
  const tiny = 0.0005; // tiny corner arcs; the rounding grows them to `roundness`
  const outline = new THREE.Shape();
  outline.moveTo(-halfInnerWidth + tiny, -halfInnerDepth);
  outline.lineTo(halfInnerWidth - tiny, -halfInnerDepth);
  outline.absarc(halfInnerWidth - tiny, -halfInnerDepth + tiny, tiny, -Math.PI / 2, 0, false);
  outline.lineTo(halfInnerWidth, halfInnerDepth - tiny);
  outline.absarc(halfInnerWidth - tiny, halfInnerDepth - tiny, tiny, 0, Math.PI / 2, false);
  outline.lineTo(-halfInnerWidth + tiny, halfInnerDepth);
  outline.absarc(-halfInnerWidth + tiny, halfInnerDepth - tiny, tiny, Math.PI / 2, Math.PI, false);
  outline.lineTo(-halfInnerWidth, -halfInnerDepth + tiny);
  outline.absarc(-halfInnerWidth + tiny, -halfInnerDepth + tiny, tiny, Math.PI, Math.PI * 1.5, false);
  const box = new THREE.ExtrudeGeometry(outline, {
    depth: Math.max(0.001, height - 2 * roundness),
    bevelEnabled: true,
    bevelThickness: roundness,
    bevelSize: roundness,
    bevelSegments: steps,
    curveSegments: steps * 2,
  });
  // Pushed out along +z from an outline in x and y: turn it so its height runs up y, and stand it on y = 0.
  box.rotateX(-Math.PI / 2);
  box.translate(0, roundness, 0);
  box.deleteAttribute('uv');
  return box;
}

/** A profile turned around the upright axis, like wood on a lathe ([out, up] points, bottom to top). */
function turnedProfile(points, stepsAround = 32) {
  const shape = new THREE.LatheGeometry(points.map(([out, up]) => new THREE.Vector2(Math.max(0, out), up)), stepsAround);
  shape.deleteAttribute('uv');
  return shape;
}

/** Points along part of a circle around (centreOut, centreUp), from one angle to another, for rounded profiles. */
function pointsAlongACircle(centreOut, centreUp, radius, fromAngle, toAngle, steps = 3) {
  return Array.from({ length: steps + 1 }, (unused, step) => {
    const angle = fromAngle + ((toAngle - fromAngle) * step) / steps;
    return [centreOut + Math.cos(angle) * radius, centreUp + Math.sin(angle) * radius];
  });
}

/** A cylinder with rounded top and bottom rims. */
export function roundedCylinder(topRadius, bottomRadius, height, roundness = 0.06, stepsAround = 32) {
  const round = Math.min(roundness, height / 2 - 0.001, topRadius - 0.001, bottomRadius - 0.001);
  return turnedProfile([
    [0, 0],
    ...pointsAlongACircle(bottomRadius - round, round, round, -Math.PI / 2, 0),
    ...pointsAlongACircle(topRadius - round, height - round, round, 0, Math.PI / 2),
    [0, height],
  ], stepsAround);
}

/** A half dome on a short rounded lip ring (the base a dome sits in). */
export function dome(radius, lip = 0.18, stepsAround = 40) {
  const profile = [[0, 0], ...pointsAlongACircle(radius + lip - 0.06, 0.06, 0.06, -Math.PI / 2, 0), [radius + lip, lip], [radius, lip]];
  for (let step = 1; step <= 12; step++) {
    const angle = (step / 12) * (Math.PI / 2);
    profile.push([Math.cos(angle) * radius, lip + Math.sin(angle) * radius]);
  }
  return turnedProfile(profile, stepsAround);
}

/** An open mast: four corner posts with cross bars every `step`. */
export function latticeMast(width, height, step = 1, bar = 0.06) {
  const parts = [];
  for (const sideX of [-1, 1]) for (const sideZ of [-1, 1]) parts.push(roundedBox(bar * 1.6, height, bar * 1.6, bar * 0.5, 1).translate((sideX * width) / 2, 0, (sideZ * width) / 2));
  for (let y = step; y < height; y += step) {
    parts.push(roundedBox(width, bar, bar, bar * 0.4, 1).translate(0, y, -width / 2), roundedBox(width, bar, bar, bar * 0.4, 1).translate(0, y, width / 2));
    parts.push(roundedBox(bar, bar, width, bar * 0.4, 1).translate(-width / 2, y, 0), roundedBox(bar, bar, width, bar * 0.4, 1).translate(width / 2, y, 0));
  }
  return joinShapes(parts);
}

/** Many shapes as one (corners and which way they face only). The shapes given are thrown away. */
export function joinShapes(shapes) {
  const plain = shapes.map((shape) => {
    const unshared = shape.index ? shape.toNonIndexed() : shape; // every triangle with corners of its own
    if (unshared !== shape) shape.dispose();
    if (!unshared.attributes.normal) unshared.computeVertexNormals();
    return unshared;
  });
  const cornerCount = plain.reduce((sum, shape) => sum + shape.attributes.position.count, 0);
  const corners = new Float32Array(cornerCount * 3);
  const facings = new Float32Array(cornerCount * 3);
  let filled = 0;
  for (const shape of plain) {
    corners.set(shape.attributes.position.array, filled * 3);
    facings.set(shape.attributes.normal.array, filled * 3);
    filled += shape.attributes.position.count;
    shape.dispose();
  }
  const joined = new THREE.BufferGeometry();
  joined.setAttribute('position', new THREE.BufferAttribute(corners, 3));
  joined.setAttribute('normal', new THREE.BufferAttribute(facings, 3));
  joined.computeBoundingSphere();
  return joined;
}
