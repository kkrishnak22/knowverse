// Pure mensuration math and Picture -> Number -> Symbol -> Factor derivation steps
// for Scenarios 1-3 of the Real-World Cuboid Studio (kv-cuboid-apps):
//   1. Painting a Room (4 walls, optional ceiling, cutouts, Rs/m² cost)
//   2. Open Tank / Pool (5 faces + partial water volume in Litres)
//   3. Brick / Box Packing (axis-aligned floor counts vs naive volume ratio)

export const formatNum = (value) => (Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, ''));

/** Scenario 1: Painting a Room calculation and 4-step derivation. */
export function paintRoomMath({ l, b, h, includeCeiling = true, cutoutsArea = 0, ratePerSqm = 25 }) {
  const wallsArea = 2 * h * (l + b);
  const ceilingArea = includeCeiling ? l * b : 0;
  const grossArea = wallsArea + ceilingArea;
  const appliedCutouts = Math.min(grossArea, Math.max(0, cutoutsArea));
  const netArea = grossArea - appliedCutouts;
  const totalCost = netArea * ratePerSqm;

  const steps = [
    {
      id: 'picture',
      highlight: includeCeiling ? ['walls', 'ceiling'] : ['walls'],
      formulaTemplate: includeCeiling ? '4 walls + ceiling − doors/windows' : '4 walls − doors/windows',
      substituted: includeCeiling
        ? `Two (${l}×${h}) walls + two (${b}×${h}) walls + ceiling (${l}×${b})`
        : `Two (${l}×${h}) walls + two (${b}×${h}) walls (ceiling skipped)`,
      value: grossArea,
      unit: 'm²',
    },
    {
      id: 'number',
      highlight: ['walls'],
      formulaTemplate: '2(l×h) + 2(b×h) = 2h(l + b)',
      substituted: `2×${h}×(${l} + ${b}) = ${2 * h}×${l + b} = ${formatNum(wallsArea)} m²`,
      value: wallsArea,
      unit: 'm²',
    },
    {
      id: 'symbol',
      highlight: includeCeiling ? ['walls', 'ceiling', 'cutouts'] : ['walls', 'cutouts'],
      formulaTemplate: includeCeiling ? 'Area = 2h(l + b) + lb − cutouts' : 'Area = 2h(l + b) − cutouts',
      substituted: includeCeiling
        ? `${formatNum(wallsArea)} + ${formatNum(ceilingArea)} − ${formatNum(appliedCutouts)} = ${formatNum(netArea)} m²`
        : `${formatNum(wallsArea)} − ${formatNum(appliedCutouts)} = ${formatNum(netArea)} m²`,
      value: netArea,
      unit: 'm²',
    },
    {
      id: 'factor',
      highlight: ['all'],
      formulaTemplate: 'Cost = Paintable Area × Rate',
      substituted: `${formatNum(netArea)} m² × ₹${formatNum(ratePerSqm)}/m² = ₹${formatNum(totalCost)}`,
      value: totalCost,
      unit: '₹',
    },
  ];

  return { wallsArea, ceilingArea, grossArea, cutoutsArea: appliedCutouts, netArea, totalCost, steps };
}

/** Scenario 2: Open Tank / Pool 5-face surface area and water capacity in Litres. */
export function openTankMath({ l, b, h, fillHeight }) {
  const baseArea = l * b;
  const wallsArea = 2 * h * (l + b);
  const surfaceArea = baseArea + wallsArea;
  const clampedFill = Math.max(0, Math.min(h, fillHeight));
  const fullVolumeM3 = l * b * h;
  const fullLitres = fullVolumeM3 * 1000;
  const fillVolumeM3 = l * b * clampedFill;
  const fillLitres = fillVolumeM3 * 1000;
  const fillPercent = h > 0 ? (clampedFill / h) * 100 : 0;

  const steps = [
    {
      id: 'picture',
      highlight: ['base', 'walls'],
      formulaTemplate: 'Open top = 5 faces (floor + 4 walls)',
      substituted: `Base (${l}×${b}) + 4 walls around perimeter 2(${l}+${b}) with height ${h}`,
      value: surfaceArea,
      unit: 'm²',
    },
    {
      id: 'number',
      highlight: ['base', 'walls'],
      formulaTemplate: 'Inner Area = lb + 2h(l + b)',
      substituted: `${formatNum(baseArea)} + 2×${h}×(${l} + ${b}) = ${formatNum(baseArea)} + ${formatNum(wallsArea)} = ${formatNum(surfaceArea)} m²`,
      value: surfaceArea,
      unit: 'm²',
    },
    {
      id: 'symbol',
      highlight: ['water'],
      formulaTemplate: 'Water Volume = l × b × fillHeight',
      substituted: `${l} × ${b} × ${formatNum(clampedFill)} = ${formatNum(fillVolumeM3)} m³ (full: ${formatNum(fullVolumeM3)} m³)`,
      value: fillVolumeM3,
      unit: 'm³',
    },
    {
      id: 'factor',
      highlight: ['water'],
      formulaTemplate: 'Capacity (Litres) = Volume (m³) × 1000',
      substituted: `${formatNum(fillVolumeM3)} × 1000 = ${formatNum(fillLitres)} L (${Math.round(fillPercent)}% of ${formatNum(fullLitres)} L)`,
      value: fillLitres,
      unit: 'L',
    },
  ];

  return {
    baseArea,
    wallsArea,
    surfaceArea,
    fillHeight: clampedFill,
    fullVolumeM3,
    fullLitres,
    fillVolumeM3,
    fillLitres,
    fillPercent,
    steps,
  };
}

const PERMUTATIONS = [
  { id: 'lbh', pick: ({ l, b, h }) => [l, b, h], labels: ['l', 'b', 'h'] },
  { id: 'lhb', pick: ({ l, b, h }) => [l, h, b], labels: ['l', 'h', 'b'] },
  { id: 'blh', pick: ({ l, b, h }) => [b, l, h], labels: ['b', 'l', 'h'] },
  { id: 'bhl', pick: ({ l, b, h }) => [b, h, l], labels: ['b', 'h', 'l'] },
  { id: 'hlb', pick: ({ l, b, h }) => [h, l, b], labels: ['h', 'l', 'b'] },
  { id: 'hbl', pick: ({ l, b, h }) => [h, b, l], labels: ['h', 'b', 'l'] },
];

function buildPackingSteps({ L, B, H }, chosen, bestOrientation, { crateVolume, brickVolume, naiveVolumeRatio, wastedVolume }) {
  const [dx, dy, dz] = chosen.dims;
  const [nx, ny, nz] = chosen.counts;
  return [
    {
      id: 'picture',
      highlight: ['crate', 'bricks'],
      formulaTemplate: 'Fit whole bricks along L, B, and H (no cutting)',
      substituted: `Orientation (${dx} × ${dy} × ${dz}) inside crate (${L} × ${B} × ${H})`,
      value: chosen.packedCount,
      unit: 'bricks',
    },
    {
      id: 'number',
      highlight: ['bricks'],
      formulaTemplate: '⌊L/dx⌋ × ⌊B/dy⌋ × ⌊H/dz⌋',
      substituted: `⌊${L}/${dx}⌋ × ⌊${B}/${dy}⌋ × ⌊${H}/${dz}⌋ = ${nx} × ${ny} × ${nz} = ${chosen.packedCount}`,
      value: chosen.packedCount,
      unit: 'bricks',
    },
    {
      id: 'symbol',
      highlight: ['waste'],
      formulaTemplate: 'Naive V_crate ÷ V_brick vs Actual packed',
      substituted: `Volume ratio ⌊${crateVolume}/${brickVolume}⌋ = ${naiveVolumeRatio} vs Actual = ${chosen.packedCount} (leftover: ${formatNum(wastedVolume)})`,
      value: naiveVolumeRatio,
      unit: 'bricks',
    },
    {
      id: 'factor',
      highlight: ['best'],
      formulaTemplate: 'Best axis orientation maximizes whole fits',
      substituted: `Best orientation (${bestOrientation.dims.join('×')}) fits ${bestOrientation.packedCount} bricks`,
      value: bestOrientation.packedCount,
      unit: 'bricks',
    },
  ];
}

/** Scenario 3: Axis-aligned brick/box packing across all 6 orientations vs naive volume division. */
export function brickPackingMath({ crate, brick, orientationIndex = 0 }) {
  const { L, B, H } = crate;
  const { l, b, h } = brick;
  const orientations = PERMUTATIONS.map((perm, idx) => {
    const [dx, dy, dz] = perm.pick(brick);
    const nx = Math.floor(L / dx);
    const ny = Math.floor(B / dy);
    const nz = Math.floor(H / dz);
    return { index: idx, id: perm.id, dims: [dx, dy, dz], labels: perm.labels, counts: [nx, ny, nz], packedCount: nx * ny * nz };
  });

  const chosen = orientations[orientationIndex] || orientations[0];
  const bestOrientation = orientations.reduce((best, cur) => (cur.packedCount > best.packedCount ? cur : best), orientations[0]);
  const crateVolume = L * B * H;
  const brickVolume = l * b * h;
  const naiveVolumeRatio = Math.floor(crateVolume / brickVolume);
  const usedVolume = chosen.packedCount * brickVolume;
  const wastedVolume = crateVolume - usedVolume;
  const steps = buildPackingSteps(crate, chosen, bestOrientation, { crateVolume, brickVolume, naiveVolumeRatio, wastedVolume });

  return { orientations, chosen, bestOrientation, crateVolume, brickVolume, naiveVolumeRatio, usedVolume, wastedVolume, steps };
}
