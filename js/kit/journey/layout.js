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
// Pads sit on a road that winds from left to right across a pale Mars plain, one chapter after
// another, with a stretch of open ground between chapters for that chapter's buildings. Units are
// metres in the 3D world; y is up, the road runs along +x and wanders in z.

export const PAD_STEP = 7.5; // road distance between two pads
export const ZONE_GAP = 9; // extra room between two chapters
export const ROAD_SWING = 3.4; // how far the road wanders to either side

/**
 * @param {{ id: string, levels: { id: string }[] }[]} chapters
 * @returns {{ pads: { id, index, chapter, x, z }[], zones: { index, x0, x1 }[], bounds: { x0, x1, z0, z1 } }}
 */
export function worldLayout(chapters) {
  const pads = [];
  const zones = [];
  let x = 0;
  let index = 0;
  chapters.forEach((c, ci) => {
    if (ci > 0) x += ZONE_GAP;
    const x0 = x - PAD_STEP * 0.6;
    c.levels.forEach((level, li) => {
      if (li > 0 || ci > 0) x += PAD_STEP;
      pads.push({ id: level.id, index, chapter: ci, x, z: Math.round(Math.sin(index * 0.9 + 0.6) * ROAD_SWING * 100) / 100 });
      index++;
    });
    zones.push({ index: ci, x0, x1: x + PAD_STEP * 0.6 });
  });
  const last = pads.at(-1)?.x ?? 0;
  return { pads, zones, bounds: { x0: -PAD_STEP, x1: last + PAD_STEP, z0: -ROAD_SWING - 6, z1: ROAD_SWING + 6 } };
}
