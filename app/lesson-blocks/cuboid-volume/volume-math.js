// Pure mathematics for the 3D volume, unit-cube packing, scaling, and capacity lab.
// No DOM or Three.js dependencies; every calculation and derivation step is unit-tested.

export const UNIT_CUBE_LIMITS = { min: 1, max: 6 };
export const SCALING_LIMITS = { minBase: 1, maxBase: 4, maxScale: 3 };

export const CAPACITY_PRESETS = [
  { id: 'milk-carton', l: 10, b: 5, h: 20, unit: 'cm' },
  { id: 'aquarium', l: 60, b: 30, h: 40, unit: 'cm' },
  { id: 'water-tank', l: 2, b: 1.5, h: 1, unit: 'm' },
];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const roundTo = (value, places) => Math.round(value * 10 ** places) / 10 ** places;

/** Total surface area of a cuboid with dimensions (l, b, h). */
export const surfaceAreaOf = ({ l, b, h }) => 2 * (l * b + b * h + h * l);

/** Volume of a cuboid with dimensions (l, b, h). */
export const volumeOf = ({ l, b, h }) => l * b * h;

/** Counts for Mode A (Unit-Cube Packing) at a given stage (1=row, 2=layer, 3=stack) and fill depth. */
export function packCuboidCounts(size, { stage = 3, filledLayers = size.h } = {}) {
  const l = clamp(Math.round(size.l), UNIT_CUBE_LIMITS.min, UNIT_CUBE_LIMITS.max);
  const b = clamp(Math.round(size.b), UNIT_CUBE_LIMITS.min, UNIT_CUBE_LIMITS.max);
  const h = clamp(Math.round(size.h), UNIT_CUBE_LIMITS.min, UNIT_CUBE_LIMITS.max);
  const safeStage = clamp(Math.round(stage), 1, 3);
  const visibleLayers = safeStage < 3 ? 1 : clamp(Math.round(filledLayers), 1, h);
  const rowCount = l;
  const layerCount = l * b;
  const totalVolume = l * b * h;
  const shownCubes = safeStage === 1 ? rowCount : safeStage === 2 ? layerCount : layerCount * visibleLayers;
  return { l, b, h, stage: safeStage, visibleLayers, rowCount, layerCount, totalVolume, shownCubes };
}

/** Coordinates (0-indexed) of every visible unit cube for Mode A. */
export function unitCubePositions(size, options = {}) {
  const { l, b, stage, visibleLayers } = packCuboidCounts(size, options);
  const maxZ = stage === 1 ? 1 : b;
  const maxY = stage < 3 ? 1 : visibleLayers;
  const cubes = [];
  for (let y = 0; y < maxY; y++) {
    for (let z = 0; z < maxZ; z++) {
      for (let x = 0; x < l; x++) {
        cubes.push({ x, y, z, layer: y + 1, row: z + 1, col: x + 1 });
      }
    }
  }
  return cubes;
}

/** Picture -> Number -> Symbol -> Factor derivation steps for Mode A (Unit Cubes). */
export function unitCubeDerivation(size, options = {}) {
  const { l, b, h, visibleLayers, rowCount, layerCount, shownCubes, totalVolume } = packCuboidCounts(size, options);
  const activeVolume = options.stage === 3 ? shownCubes : totalVolume;
  const activeLayers = options.stage === 3 ? visibleLayers : h;
  return [
    {
      id: 'row',
      highlight: ['row'],
      formulaTemplate: '1 row = l cubes',
      substituted: `1 row = ${l} unit ${l === 1 ? 'cube' : 'cubes'}`,
      value: rowCount,
      unit: 'cubes',
    },
    {
      id: 'layer',
      highlight: ['layer'],
      formulaTemplate: '1 base layer = l × b',
      substituted: `${l} × ${b} = ${layerCount} cubes`,
      value: layerCount,
      unit: 'cubes',
    },
    {
      id: 'stack',
      highlight: ['stack'],
      formulaTemplate: 'h layers = (l × b) × h',
      substituted: `${layerCount} × ${activeLayers} = ${activeVolume} cubes`,
      value: activeVolume,
      unit: 'cm³',
    },
    {
      id: 'formula',
      highlight: ['all'],
      formulaTemplate: 'Volume = l × b × h',
      substituted: `${l} × ${b} × ${h} = ${totalVolume} cm³`,
      value: totalVolume,
      unit: 'cm³',
    },
  ];
}

/** Mode B: Compare base cuboid (l, b, h) with scaled cuboid (kl*l, kb*b, kh*h). */
export function scalingComparison(baseSize, scales = {}) {
  const l = clamp(Math.round(baseSize.l), SCALING_LIMITS.minBase, SCALING_LIMITS.maxBase);
  const b = clamp(Math.round(baseSize.b), SCALING_LIMITS.minBase, SCALING_LIMITS.maxBase);
  const h = clamp(Math.round(baseSize.h), SCALING_LIMITS.minBase, SCALING_LIMITS.maxBase);
  const kl = clamp(Math.round(scales.kl ?? 2), 1, SCALING_LIMITS.maxScale);
  const kb = clamp(Math.round(scales.kb ?? kl), 1, SCALING_LIMITS.maxScale);
  const kh = clamp(Math.round(scales.kh ?? kl), 1, SCALING_LIMITS.maxScale);

  const base = { l, b, h };
  const scaled = { l: l * kl, b: b * kb, h: h * kh };
  const baseArea = surfaceAreaOf(base);
  const scaledArea = surfaceAreaOf(scaled);
  const baseVolume = volumeOf(base);
  const scaledVolume = volumeOf(scaled);
  const isUniform = kl === kb && kb === kh;

  return {
    base,
    scaled,
    scales: { kl, kb, kh },
    isUniform,
    uniformK: isUniform ? kl : null,
    baseArea,
    scaledArea,
    baseVolume,
    scaledVolume,
    areaRatio: roundTo(scaledArea / baseArea, 3),
    volumeRatio: roundTo(scaledVolume / baseVolume, 3),
  };
}

/** Picture -> Number -> Symbol -> Factor derivation steps for Mode B (Scaling Effects). */
export function scalingDerivation(baseSize, scales = {}) {
  const info = scalingComparison(baseSize, scales);
  const { base, scaled, scales: s, isUniform, uniformK, baseArea, scaledArea, baseVolume, scaledVolume, areaRatio, volumeRatio } = info;
  const kNote = isUniform ? `k = ${uniformK}` : `${s.kl} × ${s.kb} × ${s.kh}`;
  return [
    {
      id: 'sides',
      highlight: ['base', 'scaled'],
      formulaTemplate: isUniform ? '(l, b, h) → (k·l, k·b, k·h)' : '(l, b, h) → (kₗ·l, k_b·b, k_h·h)',
      substituted: `(${base.l}, ${base.b}, ${base.h}) → (${scaled.l}, ${scaled.b}, ${scaled.h}) cm`,
      value: volumeRatio,
      unit: '×',
    },
    {
      id: 'area',
      highlight: ['surface'],
      formulaTemplate: isUniform ? 'TSA_new = k² × TSA_base' : 'TSA_new = 2(l′b′ + b′h′ + h′l′)',
      substituted: `${baseArea} → ${scaledArea} cm² (${areaRatio}×${isUniform ? ` = ${uniformK}²` : ''})`,
      value: scaledArea,
      unit: 'cm²',
    },
    {
      id: 'volume',
      highlight: ['volume'],
      formulaTemplate: isUniform ? 'V_new = k³ × V_base' : 'V_new = (kₗ·k_b·k_h) × V_base',
      substituted: `${baseVolume} → ${scaledVolume} cm³ (${volumeRatio}×${isUniform ? ` = ${uniformK}³` : ''})`,
      value: scaledVolume,
      unit: 'cm³',
    },
    {
      id: 'factor',
      highlight: ['ratio'],
      formulaTemplate: isUniform ? 'Area ∝ k²  |  Volume ∝ k³' : 'V_new / V_base = kₗ × k_b × k_h',
      substituted: isUniform ? `×${uniformK}: Area ×${uniformK ** 2}, Volume ×${uniformK ** 3}` : `${kNote} = ${volumeRatio}× volume`,
      value: volumeRatio,
      unit: '×',
    },
  ];
}

/** Mode C: Capacity & unit conversions (cm³ <-> mL <-> L and m³ <-> L). */
export function capacityBreakdown({ l, b, h, unit = 'cm' }) {
  const safeUnit = unit === 'm' ? 'm' : 'cm';
  const safeL = Math.max(0.5, Number(l) || 1);
  const safeB = Math.max(0.5, Number(b) || 1);
  const safeH = Math.max(0.5, Number(h) || 1);
  const rawVolume = roundTo(safeL * safeB * safeH, 4);

  if (safeUnit === 'm') {
    const m3 = rawVolume;
    const litres = roundTo(m3 * 1000, 2);
    const ml = roundTo(litres * 1000, 0);
    const cm3 = ml;
    return { l: safeL, b: safeB, h: safeH, unit: 'm', rawVolume: m3, cm3, ml, litres, m3 };
  }

  const cm3 = roundTo(rawVolume, 2);
  const ml = cm3;
  const litres = roundTo(cm3 / 1000, 4);
  const m3 = roundTo(cm3 / 1_000_000, 6);
  return { l: safeL, b: safeB, h: safeH, unit: 'cm', rawVolume: cm3, cm3, ml, litres, m3 };
}

/** Picture -> Number -> Symbol -> Factor derivation steps for Mode C (Capacity). */
export function capacityDerivation(container) {
  const cap = capacityBreakdown(container);
  const isMetres = cap.unit === 'm';
  return [
    {
      id: 'dims',
      highlight: ['container'],
      formulaTemplate: `Dimensions in ${cap.unit}`,
      substituted: `l = ${cap.l} ${cap.unit}, b = ${cap.b} ${cap.unit}, h = ${cap.h} ${cap.unit}`,
      value: cap.rawVolume,
      unit: `${cap.unit}³`,
    },
    {
      id: 'volume',
      highlight: ['fill'],
      formulaTemplate: 'V = l × b × h',
      substituted: `${cap.l} × ${cap.b} × ${cap.h} = ${cap.rawVolume} ${cap.unit}³`,
      value: cap.rawVolume,
      unit: `${cap.unit}³`,
    },
    {
      id: 'bridge',
      highlight: ['convert'],
      formulaTemplate: isMetres ? '1 m³ = 1000 L' : '1 cm³ = 1 mL  |  1000 cm³ = 1 L',
      substituted: isMetres ? `${cap.m3} m³ × 1000 = ${cap.litres} L` : `${cap.cm3} cm³ = ${cap.ml} mL = ${cap.litres} L`,
      value: cap.litres,
      unit: 'L',
    },
    {
      id: 'capacity',
      highlight: ['total'],
      formulaTemplate: isMetres ? 'Litres = V(m³) × 1000' : 'Litres = V(cm³) ÷ 1000',
      substituted: `${cap.litres} L (${cap.ml.toLocaleString('en-US')} mL)`,
      value: cap.litres,
      unit: 'L',
    },
  ];
}
