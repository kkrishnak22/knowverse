// The journey map's layout: where each chapter's region and each level's stop sits, and the road
// that joins them. Pure maths (no DOM), so tests can check it.
//
// The journey reads bottom to top, like a mobile adventure map: level 1 sits at the bottom of the
// first region and the road climbs, region by region, to the newest chapter at the top, with a
// "coming soon" island above it. Coordinates are CSS pixels (1 unit = 1 px), so stops stay the same
// comfortable size on a phone and on a desktop; only the road's swing gets wider on wide screens.

export const STOP_R = 30; // stop radius: 60 px across, well over the 44 px tap minimum
const LEVEL_GAP = 168; // vertical distance between two stops
const BANNER = 190; // room for a region's banner (above its first stop)
const REGION_PAD = 96; // room below a region's first stop
const SOON = 300; // the "coming soon" island at the top
const BOTTOM = 260; // room under level 1, so it can sit mid-screen (and clear of the level card)

/**
 * @param {{ id: string, levels: { id: string }[] }[]} chapters  In course order.
 * @param {number} width  The map's width in CSS px.
 * @returns {{ width, height, regions: { id, index, top, bottom, banner: { x, y } }[], stops: { id, index, chapter, x, y }[], soon: { top, bottom } }}
 */
export function layoutJourney(chapters, width) {
  const w = Math.max(320, Math.round(width));
  // How far the road wanders left and right of the middle (narrower on phones, leaving the edges to scenery).
  const swing = Math.min(w * (w < 600 ? 0.25 : 0.3), 260);
  const mid = w / 2;
  const heights = chapters.map((c) => Math.round(BANNER + REGION_PAD + Math.max(0, c.levels.length - 1) * LEVEL_GAP + LEVEL_GAP * 0.6));
  const height = SOON + heights.reduce((a, b) => a + b, 0) + BOTTOM;
  const regions = [];
  const stops = [];
  let bottom = height - BOTTOM;
  let index = 0;
  chapters.forEach((c, ci) => {
    const top = bottom - heights[ci];
    regions.push({ id: c.id, index: ci, top, bottom, banner: { x: mid, y: top + 74 } });
    c.levels.forEach((level, li) => {
      // A gentle S: each stop steps sideways from the last, never jumping across the whole map.
      const phase = index * 1.15 + 0.4;
      stops.push({ id: level.id, index, chapter: ci, x: Math.round(mid + Math.sin(phase) * swing), y: Math.round(bottom - REGION_PAD - li * LEVEL_GAP) });
      index++;
    });
    bottom = top;
  });
  if (regions.length) regions[0].bottom = height; // the first world reaches the bottom edge (its ground)
  return { width: w, height, regions, stops, soon: { top: 0, bottom: SOON } };
}

/** The road between two stops: a smooth S-curve (an SVG path segment from a to b). */
export function roadSegment(a, b) {
  const dy = (b.y - a.y) * 0.55;
  return `M${a.x} ${a.y} C${a.x} ${a.y + dy} ${b.x} ${b.y - dy} ${b.x} ${b.y}`;
}

/** A point part-way along a road segment (t from 0 to 1), for driving the rover along it. */
export function pointOnSegment(a, b, t) {
  const dy = (b.y - a.y) * 0.55;
  const p = [a, { x: a.x, y: a.y + dy }, { x: b.x, y: b.y - dy }, b];
  const u = 1 - t;
  const x = u * u * u * p[0].x + 3 * u * u * t * p[1].x + 3 * u * t * t * p[2].x + t * t * t * p[3].x;
  const y = u * u * u * p[0].y + 3 * u * u * t * p[1].y + 3 * u * t * t * p[2].y + t * t * t * p[3].y;
  return { x, y };
}

/** Roughly how long a level takes, in minutes (rover levels are a fixed length). */
export function minutesFor(note) {
  if (note.level === 'rover') return 6;
  const words = String(note.body || '').split(/\s+/).length;
  return Math.max(4, Math.round(words / 110 + 3));
}

// ---------- The 3D map (js/kit/journey/world3d.js) ----------
// The course is a row of cities, one per chapter, joined by a highway across a pale Mars plain.
// The cities sit beside the highway, alternating sides (far, near, far…). Each stands on a raised
// platform with a loop road; an entry spur leaves the highway into the loop's left side, the route
// runs round the half of the loop facing away from the highway past the chapter's pads, and an
// exit spur leads back through the city's gate. No pads sit on the highway itself.
// Units are metres; y is up, the highway runs along +x.

export const SIDE_GAP = 3.5; // from the highway's middle to a city platform's edge
export const HIGHWAY_GAP = 10; // highway between one city's exit spur and the next city's entry spur
export const LOOP_B = 5; // loop half depth (z)
export const LOOP_R = 4; // loop corner radius (wider than the road's edge strips, so they never fold)
export const TURN_R = 4.2; // the highway's curve into and out of a loop
export const CITY_MARGIN = 10; // platform beyond the loop's centre line (room for scenes and buildings)
const STEP = 0.5; // spacing of route points

/** Loop half width for a chapter with n levels: about 6.5 m of road between pads. */
export const loopA = (n) => Math.max(8, 2.6 + n * 1.75);

/** Points along a rounded-rectangle loop, from angle-ordered corners; `half` picks back or front. */
function loopPoints(cx, cz, A, half) {
  const B = LOOP_B;
  const R = LOOP_R;
  const pts = [];
  const line = (x0, z0, x1, z1) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / STEP));
    for (let i = 1; i <= n; i++) pts.push([x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n]);
  };
  const arc = (ax, az, a0, a1) => {
    const n = Math.max(2, Math.round((Math.abs(a1 - a0) * R) / STEP));
    for (let i = 1; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([ax + Math.cos(a) * R, az + Math.sin(a) * R]); }
  };
  if (half === 'back') {
    // left middle → up the left side → round the back (−z) → down the right side → right middle
    pts.push([cx - A, cz]);
    line(cx - A, cz, cx - A, cz - B + R);
    arc(cx - A + R, cz - B + R, Math.PI, Math.PI * 1.5);
    line(cx - A + R, cz - B, cx + A - R, cz - B);
    arc(cx + A - R, cz - B + R, Math.PI * 1.5, Math.PI * 2);
    line(cx + A, cz - B + R, cx + A, cz);
  } else {
    // right middle → down the right side → round the front (+z) → up the left side → left middle
    pts.push([cx + A, cz]);
    line(cx + A, cz, cx + A, cz + B - R);
    arc(cx + A - R, cz + B - R, 0, Math.PI / 2);
    line(cx + A - R, cz + B, cx - A + R, cz + B);
    arc(cx - A + R, cz + B - R, Math.PI / 2, Math.PI);
    line(cx - A, cz + B - R, cx - A, cz);
  }
  return pts;
}

const lengthOf = (pts) => pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
function pointAt(pts, d) {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + seg >= d) { const t = (d - acc) / seg; return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; }
    acc += seg;
  }
  return pts.at(-1);
}

/**
 * @param {{ id: string, levels: { id: string }[] }[]} chapters
 * @returns {{
 *   pads: { id, index, chapter, x, z }[],
 *   zones: { index, x0, x1 }[],
 *   cities: { index, side, cx, cz, A, B, R, halfW, halfD, gate: { x, z }, front: [x, z][] }[],
 *   route: [x, z][],
 *   bounds: { x0, x1, z0, z1 },
 * }}
 */
export function worldLayout(chapters) {
  const pads = [];
  const zones = [];
  const cities = [];
  const route = [];
  const T = TURN_R;
  const line = (x0, z0, x1, z1) => { const out = []; const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / STEP)); for (let i = 1; i <= n; i++) out.push([x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n]); return out; };
  const arc = (ox, oz, a0, a1) => { const out = []; for (let i = 1; i <= 12; i++) { const t = a0 + ((a1 - a0) * i) / 12; out.push([ox + Math.cos(t) * T, oz + Math.sin(t) * T]); } return out; };
  let index = 0;
  let prevRight = null; // x where the last city's exit spur rejoins the highway
  route.push([-T - 6, 0]);
  chapters.forEach((c, ci) => {
    const A = loopA(c.levels.length);
    const halfW = A + CITY_MARGIN;
    const halfD = LOOP_B + CITY_MARGIN;
    const s = ci % 2 ? 1 : -1; // −1: beside the road on the far side; +1: on the near side (cities alternate)
    const cz = s * (halfD + SIDE_GAP);
    const cx = prevRight === null ? A + T : prevRight + HIGHWAY_GAP + A + T;
    // highway → entry spur: curve towards the city and run straight to the loop's left middle
    route.push(...line(route.at(-1)[0], 0, cx - A - T, 0));
    route.push(...arc(cx - A - T, s * T, -s * Math.PI / 2, 0));
    route.push(...line(cx - A, s * T, cx - A, cz));
    // round the half of the loop facing away from the highway, past the pads
    const away = s < 0 ? loopPoints(cx, cz, A, 'back') : loopPoints(cx, cz, A, 'front').reverse();
    route.push(...away.slice(1));
    // exit spur: straight back towards the highway, through the gate, and curve onto the road
    route.push(...line(cx + A, cz, cx + A, s * T));
    route.push(...arc(cx + A + T, s * T, Math.PI, s < 0 ? Math.PI / 2 : Math.PI * 1.5));
    prevRight = cx + A + T;
    const len = lengthOf(away);
    c.levels.forEach((level, li) => {
      const [x, z] = pointAt(away, (len * (li + 0.5)) / c.levels.length);
      pads.push({ id: level.id, index, chapter: ci, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 });
      index++;
    });
    zones.push({ index: ci, x0: cx - halfW, x1: cx + halfW });
    // the loop's other half (facing the highway) closes the circle; the gate stands on the exit spur
    const rest = s < 0 ? loopPoints(cx, cz, A, 'front') : loopPoints(cx, cz, A, 'back').reverse();
    cities.push({ index: ci, side: s, cx, cz, A, B: LOOP_B, R: LOOP_R, halfW, halfD, gate: { x: cx + A, z: cz - s * (halfD - 2.2) }, front: rest });
  });
  route.push(...line(route.at(-1)[0], 0, (prevRight ?? 0) + 6, 0));
  const xs = zones.flatMap((z) => [z.x0, z.x1]);
  const zs = cities.flatMap((c) => [c.cz - c.halfD, c.cz + c.halfD]);
  return {
    pads, zones, cities, route,
    bounds: { x0: Math.min(0, ...xs) - 4, x1: Math.max(0, ...xs) + 4, z0: Math.min(-6, ...zs) - 3, z1: Math.max(6, ...zs) + 3 },
  };
}
