// Pure geometry & instance-buffer builders for volume-scene-3d.js.
// Populates the shared InstancedMesh (unit cubes) and merged LineSegments buffer (grid/wireframes)
// with zero per-cube Mesh allocations.

import * as THREE from '../../../outside-libraries/three.js';
import { unitCubePositions, scalingComparison, capacityBreakdown } from './volume-math.js';

export const MAX_CUBES = 1800;
export const MAX_LINE_VERTICES = 1400;

const COLOR_DEFAULT = new THREE.Color(0x2dd4bf);
const COLOR_TOP_LAYER = new THREE.Color(0xa78bfa);
const COLOR_HIGHLIGHT = new THREE.Color(0xfbbf24);
const COLOR_BASE_BOX = new THREE.Color(0x5eead4);
const COLOR_SCALED_BOX = new THREE.Color(0xa78bfa);

const dummy = new THREE.Object3D();

/** Append 12 wireframe edge segments of a box centered at (cx, cy, cz) into `out` array. */
function pushBoxEdges(out, cx, cy, cz, sx, sy, sz) {
  const x0 = cx - sx / 2;
  const x1 = cx + sx / 2;
  const y0 = cy - sy / 2;
  const y1 = cy + sy / 2;
  const z0 = cz - sz / 2;
  const z1 = cz + sz / 2;
  const seg = (ax, ay, az, bx, by, bz) => out.push(ax, ay, az, bx, by, bz);
  seg(x0, y0, z0, x1, y0, z0); seg(x1, y0, z0, x1, y0, z1); seg(x1, y0, z1, x0, y0, z1); seg(x0, y0, z1, x0, y0, z0);
  seg(x0, y1, z0, x1, y1, z0); seg(x1, y1, z0, x1, y1, z1); seg(x1, y1, z1, x0, y1, z1); seg(x0, y1, z1, x0, y1, z0);
  seg(x0, y0, z0, x0, y1, z0); seg(x1, y0, z0, x1, y1, z0); seg(x1, y0, z1, x1, y1, z1); seg(x0, y0, z1, x0, y1, z1);
}

/** Append outer face grid lines (subdivisions nx, ny, nz) for a box centered at (cx, cy, cz). */
function pushOuterGrid(out, cx, cy, cz, sx, sy, sz, nx, ny, nz) {
  const x0 = cx - sx / 2;
  const x1 = cx + sx / 2;
  const y0 = cy - sy / 2;
  const y1 = cy + sy / 2;
  const z0 = cz - sz / 2;
  const z1 = cz + sz / 2;
  const seg = (ax, ay, az, bx, by, bz) => out.push(ax, ay, az, bx, by, bz);
  for (let i = 1; i < nx; i++) {
    const x = x0 + (sx * i) / nx;
    seg(x, y0, z1, x, y1, z1); seg(x, y0, z0, x, y1, z0);
    seg(x, y1, z0, x, y1, z1); seg(x, y0, z0, x, y0, z1);
  }
  for (let j = 1; j < ny; j++) {
    const y = y0 + (sy * j) / ny;
    seg(x0, y, z1, x1, y, z1); seg(x0, y, z0, x1, y, z0);
    seg(x1, y, z0, x1, y, z1); seg(x0, y, z0, x0, y, z1);
  }
  for (let k = 1; k < nz; k++) {
    const z = z0 + (sz * k) / nz;
    seg(x1, y0, z, x1, y1, z); seg(x0, y0, z, x0, y1, z);
    seg(x0, y1, z, x1, y1, z); seg(x0, y0, z, x1, y0, z);
  }
}

function packColorFor(cube, state) {
  const litRow = state.highlightStep === 'row' && cube.y === 0 && cube.z === 0;
  const litLayer = state.highlightStep === 'layer' && cube.y === 0;
  const activeLayer = state.packStage < 3 ? 0 : state.filledLayers - 1;
  const litStack = state.highlightStep === 'stack' && cube.y === activeLayer;
  if (litRow || litLayer || litStack) return COLOR_HIGHLIGHT;
  return cube.y % 2 === 0 ? COLOR_DEFAULT : COLOR_TOP_LAYER;
}

/** Populate instanced cubes + merged wireframe for Mode A (Unit-Cube Packing). */
export function fillPackGeometry(cubeMesh, wireCoords, state, explodeAmount) {
  const { l, b, h, packStage, filledLayers } = state;
  const gap = explodeAmount * 0.42;
  const totalH = h + (h - 1) * gap;
  const cubes = unitCubePositions(state, { stage: packStage, filledLayers });
  const count = Math.min(cubes.length, MAX_CUBES);

  for (let i = 0; i < count; i++) {
    const c = cubes[i];
    dummy.position.set(c.x + 0.5 - l / 2, c.y * (1 + gap) + 0.5 - totalH / 2, c.z + 0.5 - b / 2);
    dummy.scale.set(0.92, 0.92, 0.92);
    dummy.updateMatrix();
    cubeMesh.setMatrixAt(i, dummy.matrix);
    cubeMesh.setColorAt(i, packColorFor(c, state));
  }
  cubeMesh.count = count;
  pushBoxEdges(wireCoords, 0, 0, 0, l, totalH, b);
  return { cameraDistance: Math.max(l, b, totalH) * 2.15 + 3.5 };
}

function fillOneScaledCuboid(cubeMesh, wireCoords, startIndex, box, offsetX, cubeScale, color) {
  let idx = startIndex;
  const { l, b, h } = box;
  const sx = l * cubeScale;
  const sy = h * cubeScale;
  const sz = b * cubeScale;
  for (let y = 0; y < h; y++) {
    for (let z = 0; z < b; z++) {
      for (let x = 0; x < l; x++) {
        if (idx >= MAX_CUBES) break;
        dummy.position.set(offsetX + (x + 0.5 - l / 2) * cubeScale, (y + 0.5 - h / 2) * cubeScale, (z + 0.5 - b / 2) * cubeScale);
        dummy.scale.set(0.9 * cubeScale, 0.9 * cubeScale, 0.9 * cubeScale);
        dummy.updateMatrix();
        cubeMesh.setMatrixAt(idx, dummy.matrix);
        cubeMesh.setColorAt(idx, color);
        idx++;
      }
    }
  }
  pushBoxEdges(wireCoords, offsetX, 0, 0, sx, sy, sz);
  pushOuterGrid(wireCoords, offsetX, 0, 0, sx, sy, sz, l, h, b);
  return idx;
}

/** Populate instanced cubes + merged grids for Mode B (Scaling Comparison). */
export function fillScaleGeometry(cubeMesh, wireCoords, state) {
  const { base, scaled } = scalingComparison(state.base, state.scales);
  const maxSpan = Math.max(scaled.l, scaled.b, scaled.h, 4);
  const unit = 5.2 / maxSpan;
  const gap = Math.max(2.2, (base.l + scaled.l) * unit * 0.55 + 1.4);
  const leftOffset = -gap * 0.6;
  const rightOffset = gap * 0.6;

  let idx = fillOneScaledCuboid(cubeMesh, wireCoords, 0, base, leftOffset, unit, COLOR_BASE_BOX);
  idx = fillOneScaledCuboid(cubeMesh, wireCoords, idx, scaled, rightOffset, unit, COLOR_SCALED_BOX);
  cubeMesh.count = idx;
  return { cameraDistance: Math.max(10.5, gap * 2.1 + 4) };
}

/** Populate wireframe + translucent liquid mesh for Mode C (Capacity). */
export function fillCapacityGeometry(cubeMesh, liquidMesh, wireCoords, state) {
  cubeMesh.count = 0;
  const cap = capacityBreakdown(state.capacity);
  const maxDim = Math.max(cap.l, cap.b, cap.h, 1);
  const scale = 5.4 / maxDim;
  const sx = cap.l * scale;
  const sy = cap.h * scale;
  const sz = cap.b * scale;

  liquidMesh.visible = true;
  liquidMesh.scale.set(sx * 0.96, sy * 0.82, sz * 0.96);
  liquidMesh.position.set(0, -sy * 0.08, 0);
  pushBoxEdges(wireCoords, 0, 0, 0, sx, sy, sz);
  return { cameraDistance: Math.max(sx, sy, sz) * 1.9 + 3.5 };
}
