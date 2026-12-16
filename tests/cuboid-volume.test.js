// Unit tests for the 3D volume, unit-cube packing, scaling & capacity lab (kv-cuboid-volume).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CAPACITY_PRESETS,
  packCuboidCounts,
  unitCubePositions,
  unitCubeDerivation,
  scalingComparison,
  scalingDerivation,
  capacityBreakdown,
  capacityDerivation,
} from '../app/lesson-blocks/cuboid-volume/volume-math.js';
import { VOLUME_WORDS } from '../app/lesson-blocks/cuboid-volume/volume-words.js';

function sameShape(a, b, path = '') {
  for (const [k, v] of Object.entries(a)) {
    const p = `${path}${k}`;
    assert.ok(k in b, `Missing key "${p}"`);
    assert.equal(typeof b[k], typeof v, `"${p}" has the same value type`);
    if (Array.isArray(v)) assert.equal(b[k].length, v.length, `"${p}" has same array length`);
    else if (v && typeof v === 'object') sameShape(v, b[k], `${p}.`);
  }
}

test('Mode A: unit-cube packing builds row -> base layer -> stacked layers', () => {
  const size = { l: 5, b: 3, h: 4 };
  const row = packCuboidCounts(size, { stage: 1 });
  assert.equal(row.shownCubes, 5);
  assert.equal(unitCubePositions(size, { stage: 1 }).length, 5);

  const layer = packCuboidCounts(size, { stage: 2 });
  assert.equal(layer.shownCubes, 15);
  assert.equal(unitCubePositions(size, { stage: 2 }).length, 15);

  const partial = packCuboidCounts(size, { stage: 3, filledLayers: 2 });
  assert.equal(partial.shownCubes, 30);
  assert.equal(partial.totalVolume, 60);

  const full = packCuboidCounts(size, { stage: 3, filledLayers: 4 });
  assert.equal(full.shownCubes, 60);
  assert.equal(unitCubePositions(size, { stage: 3, filledLayers: 4 }).length, 60);
});

test('Mode A: unit-cube derivation follows Picture -> Number -> Symbol -> Factor', () => {
  const steps = unitCubeDerivation({ l: 4, b: 3, h: 2 }, { stage: 3, filledLayers: 2 });
  assert.deepEqual(steps.map((s) => s.id), ['row', 'layer', 'stack', 'formula']);
  assert.deepEqual(steps.map((s) => s.value), [4, 12, 24, 24]);
  assert.match(steps[3].substituted, /4 × 3 × 2 = 24 cm³/);
});

test('Mode B: uniform scaling grows surface area by k^2 and volume by k^3', () => {
  for (const base of [{ l: 1, b: 2, h: 3 }, { l: 2, b: 3, h: 4 }]) {
    for (const k of [1, 2, 3]) {
      const info = scalingComparison(base, { kl: k, kb: k, kh: k });
      assert.equal(info.isUniform, true);
      assert.equal(info.areaRatio, k * k);
      assert.equal(info.volumeRatio, k * k * k);
    }
  }
});

test('Mode B: per-axis scaling multiplies volume by kl * kb * kh and computes exact TSA', () => {
  const info = scalingComparison({ l: 2, b: 3, h: 1 }, { kl: 2, kb: 3, kh: 1 });
  assert.equal(info.isUniform, false);
  assert.equal(info.baseVolume, 6);
  assert.equal(info.scaledVolume, 36);
  assert.equal(info.volumeRatio, 6);
  assert.equal(info.baseArea, 2 * (6 + 3 + 2));
  assert.equal(info.scaledArea, 2 * (4 * 9 + 9 * 1 + 1 * 4));
  const steps = scalingDerivation({ l: 2, b: 2, h: 1 }, { kl: 2, kb: 2, kh: 2 });
  assert.equal(steps.length, 4);
  assert.equal(steps[2].value, 32);
});

test('Mode C: capacity conversions connect cm^3, mL, L, and m^3 accurately', () => {
  const carton = capacityBreakdown(CAPACITY_PRESETS[0]); // 10 x 5 x 20 cm
  assert.equal(carton.cm3, 1000);
  assert.equal(carton.ml, 1000);
  assert.equal(carton.litres, 1);

  const aquarium = capacityBreakdown(CAPACITY_PRESETS[1]); // 60 x 30 x 40 cm
  assert.equal(aquarium.cm3, 72000);
  assert.equal(aquarium.litres, 72);

  const tank = capacityBreakdown(CAPACITY_PRESETS[2]); // 2 x 1.5 x 1 m
  assert.equal(tank.m3, 3);
  assert.equal(tank.litres, 3000);
  assert.equal(tank.ml, 3_000_000);

  const steps = capacityDerivation(CAPACITY_PRESETS[2]);
  assert.equal(steps.length, 4);
  assert.equal(steps[3].value, 3000);
});

test('VOLUME_WORDS keeps full English and Telugish parity', () => {
  sameShape(VOLUME_WORDS.en, VOLUME_WORDS.te);
  sameShape(VOLUME_WORDS.te, VOLUME_WORDS.en);
});

test('cuboid-volume loads Three.js only dynamically on interaction, never statically', () => {
  const mainSrc = readFileSync('app/lesson-blocks/cuboid-volume/cuboid-volume.js', 'utf8');
  assert.doesNotMatch(mainSrc, /outside-libraries\/three\.js/);
  assert.doesNotMatch(mainSrc, /^\s*import\s+.*volume-scene-3d\.js/m);
  assert.match(mainSrc, /import\(['"]\.\/volume-scene-3d\.js['"]\)/);
  assert.match(mainSrc, /whenTheUserReachesFor/);
  assert.match(mainSrc, /theVisitorHasClickedOrTyped/);
  assert.doesNotMatch(mainSrc, /whenItComesIntoView/);
});
