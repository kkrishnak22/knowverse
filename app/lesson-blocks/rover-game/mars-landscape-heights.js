// The Mars landscape as numbers: heights, normals, colours and where the ground is stony.
// Pure (no three.js, no DOM), so it runs in a background thread (./build-landscape-in-background.js) while the page
// stays smooth, and the scene uses the same height function to stand things on the ground.

import { createNoise, smoothstep } from '../../shared/landscape-noise.js';

export const TILE = 1.2; // world units per grid tile
export const TERRAIN_SIZE = 240; // world units across
export const TERRAIN_SEGS = 384; // grid cells per side

const noise = createNoise(7);

/**
 * Layered rock: heights snap into ledges with steep risers, the way sedimentary layers erode
 * into the stepped cliffs and mesas of Martian canyons.
 */
export function terrace(h, step) {
  const k = h / step;
  const f = k - Math.floor(k);
  return (Math.floor(k) + smoothstep(0.5, 0.92, f)) * step;
}

/** Terrain height at world (x, z) for an n×n mission. The mission grid stays nearly flat so the rover can drive. */
export function makeHeight(n) {
  const half = (n * TILE) / 2 + TILE * 0.7;
  const craters = [
    [-14, -9, 4.5], [17, -6, 3.2], [-9, 15, 5.5], [24, 18, 7], [-26, -22, 9], [8, -24, 4], [30, -30, 6],
  ];
  return (x, z) => {
    const dx = Math.max(Math.abs(x) - half, 0);
    const dz = Math.max(Math.abs(z) - half, 0);
    const out = smoothstep(0, 7, Math.hypot(dx, dz));
    const micro = noise.fbm2(x * 0.55, z * 0.55, 3) * 0.035;
    let h = micro;
    if (out > 0) {
      let land = noise.fbm2(x * 0.045, z * 0.045, 5) * 2.2 + noise.fbm2(x * 0.18, z * 0.18, 3) * 0.35;
      for (const [cx, cz, r] of craters) {
        const d = Math.hypot(x - cx, z - cz) / r;
        if (d < 1.6) land += d < 1 ? (d * d - 1) * r * 0.22 : Math.exp(-((d - 1) * (d - 1)) * 9) * r * 0.12;
      }
      h += out * land;
    }
    const far = smoothstep(20, 62, Math.hypot(x, z));
    if (far > 0) {
      // Ridges cut into layered rock: flat-topped mesas with stepped cliff faces.
      const ridge = noise.ridged2(x * 0.016 + 3, z * 0.016 - 7, 5) * 12.5 - 1.5;
      const mesa = Math.min(ridge, 8.5 + noise.fbm2(x * 0.05, z * 0.05, 2) * 1.2); // eroded flat tops
      h += far * terrace(mesa, 1.7);
    }
    return h;
  };
}

// Colours are given as sRGB hex and mixed in linear light, as three.js does with THREE.Color.
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const hex = (s) => [1, 3, 5].map((i) => toLinear(parseInt(s.slice(i, i + 2), 16) / 255));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// Mars is butterscotch dust over darker, greyer basalt, not one saturated orange.
const DUST = hex('#c79470');
const RUST = hex('#9a5a3a');
const PALE = hex('#dcb894');
const DARK_SAND = hex('#70462f');

/**
 * Everything the terrain mesh needs, vertex by vertex, in the vertex order of a
 * PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, TERRAIN_SEGS, TERRAIN_SEGS) rotated flat:
 * vertex (ix, iz) sits at x = ix·cell − size/2, z = iz·cell − size/2.
 * Returns typed arrays (cheap to hand between threads).
 */
export function terrainData(n) {
  const heightAt = makeHeight(n);
  const segs = TERRAIN_SEGS;
  const side = segs + 1;
  const cell = TERRAIN_SIZE / segs;
  const half = TERRAIN_SIZE / 2;
  const heights = new Float32Array(side * side);
  const colors = new Float32Array(side * side * 3);
  const stones = new Float32Array(side * side);
  for (let iz = 0; iz < side; iz++) {
    const z = iz * cell - half;
    for (let ix = 0; ix < side; ix++) {
      const x = ix * cell - half;
      const i = iz * side + ix;
      heights[i] = heightAt(x, z);
      const n1 = noise.fbm2(x * 0.08, z * 0.08, 4) * 0.5 + 0.5;
      const n2 = noise.fbm2(x * 0.6 + 40, z * 0.6, 3) * 0.5 + 0.5;
      const n3 = noise.fbm2(x * 0.03 + 17, z * 0.03 - 5, 3) * 0.5 + 0.5;
      let c = mix(RUST, DUST, smoothstep(0.25, 0.75, n1));
      c = mix(c, PALE, smoothstep(0.62, 0.9, n2) * 0.3);
      c = mix(c, DARK_SAND, smoothstep(0.52, 0.78, n3) * 0.45); // wind-sorted dark sand
      colors.set(c, i * 3);
      // Stony patches between drifts of sand; a little everywhere, so no area looks smooth.
      stones[i] = 0.25 + 0.65 * smoothstep(-0.12, 0.3, noise.fbm2(x * 0.11 - 9, z * 0.11 + 4, 4));
    }
  }
  // Normals from the height grid (central differences; one-sided at the edges).
  const normals = new Float32Array(side * side * 3);
  const h = (ix, iz) => heights[Math.min(segs, Math.max(0, iz)) * side + Math.min(segs, Math.max(0, ix))];
  for (let iz = 0; iz < side; iz++) {
    for (let ix = 0; ix < side; ix++) {
      const dx = (h(ix + 1, iz) - h(ix - 1, iz)) / (2 * cell);
      const dz = (h(ix, iz + 1) - h(ix, iz - 1)) / (2 * cell);
      const len = Math.hypot(dx, 1, dz);
      normals.set([-dx / len, 1 / len, -dz / len], (iz * side + ix) * 3);
    }
  }
  return { n, heights, normals, colors, stones };
}
