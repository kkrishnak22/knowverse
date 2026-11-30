// The journey map's scenery, drawn once as SVG (crisp at any size, nothing to download).
// Each chapter has a world of its own, and the journey goes home from Mars:
//   Mars Base (chapter 1) → Launch Bay (chapter 2, out in space) → Python City (chapter 3, Earth)
// and a "coming soon" island floats above the newest chapter. Scenery is decoration only: it is
// drawn under the road and the stops and is hidden from screen readers.

const NS = 'http://www.w3.org/2000/svg';

function S(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  el.append(...kids.flat().filter(Boolean));
  return el;
}

/** A seeded random number generator, so the scenery looks the same on every visit. */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/**
 * A big prop (the base, the rocket, the dish), scaled down on narrow screens around its anchor so
 * it stays at the edge and clear of the road.
 */
function prop(g, x, y, width, kids) {
  const k = Math.max(0.55, Math.min(1, width / 900));
  g.append(S('g', { transform: `translate(${x} ${y}) scale(${k.toFixed(3)}) translate(${-x} ${-y})` }, kids));
}

/** Each world's colours: sky at the top of its region, ground at the bottom, and accents. */
export const WORLDS = [
  { key: 'mars', top: '#4a1d14', bottom: '#8c3b1c', far: '#6e2c17', near: '#a2482193', accent: '#ff8a4c', road: '#ffd2a8' },
  { key: 'launch', top: '#0d1030', bottom: '#2a1a4a', far: '#1a1840', near: '#3a2a66', accent: '#7fd8ff', road: '#cfe9ff' },
  { key: 'city', top: '#082a2c', bottom: '#0f4a3e', far: '#0c3a36', near: '#14574a', accent: '#3ddc97', road: '#d8fff0' },
];
export const worldOf = (i) => WORLDS[Math.min(i, WORLDS.length - 1)];

/**
 * Draw the whole map's scenery into `g`.
 * @param {SVGGElement} g
 * @param {ReturnType<import('./layout.js').layoutJourney>} map
 * @param {string} uid  A prefix for gradient ids (one map per page, but stay safe).
 */
export function drawScenery(g, map, uid, soonLabel) {
  const defs = S('defs');
  g.append(defs);
  const { width: w } = map;
  // Regions, bottom to top, each with its own sky; a soft blend where two worlds meet.
  map.regions.forEach((r, i) => {
    const world = worldOf(i);
    const id = `${uid}-sky${i}`;
    defs.append(S('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, S('stop', { offset: 0, 'stop-color': world.top }), S('stop', { offset: 1, 'stop-color': world.bottom })));
    g.append(S('rect', { x: 0, y: r.top, width: w, height: r.bottom - r.top + 1, fill: `url(#${id})` }));
    const draw = [mars, launch, city][Math.min(i, 2)];
    draw(g, { x: 0, y: r.top, w, h: r.bottom - r.top }, world, rng(97 + i * 31));
  });
  map.regions.forEach((r, i) => {
    if (!i) return;
    const below = worldOf(i - 1);
    const id = `${uid}-blend${i}`;
    defs.append(S('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, S('stop', { offset: 0, 'stop-color': below.top, 'stop-opacity': 0 }), S('stop', { offset: 1, 'stop-color': below.top })));
    g.append(S('rect', { x: 0, y: r.bottom - 110, width: w, height: 110, fill: `url(#${id})` }));
  });
  soon(g, { x: 0, y: map.soon.top, w, h: map.soon.bottom - map.soon.top }, uid, defs, soonLabel, rng(7));
}

// ---------- Mars Base: rust dunes, craters, rocks, the base dome and its antenna ----------
function mars(g, b, world, r) {
  for (let i = 0; i < 4; i++) {
    const y = b.y + b.h * (0.3 + i * 0.2);
    const amp = 18 + r() * 22;
    const len = 260 + r() * 200;
    let d = `M0 ${y}`;
    for (let x = 0; x <= b.w + len; x += len / 2) d += ` Q${x + len / 4} ${y - amp * (x / (len / 2) % 2 ? -1 : 1)} ${x + len / 2} ${y}`;
    d += ` V${b.y + b.h} H0 Z`;
    g.append(S('path', { d, fill: i % 2 ? world.far : '#7a3219', opacity: 0.55 + i * 0.1 }));
  }
  for (let i = 0; i < 14; i++) {
    const cx = r() * b.w;
    const cy = b.y + b.h * (0.25 + r() * 0.7);
    const rx = 10 + r() * 34;
    g.append(S('ellipse', { cx, cy, rx, ry: rx * 0.36, fill: '#5e2412', opacity: 0.7 }), S('ellipse', { cx, cy: cy - rx * 0.06, rx: rx * 0.86, ry: rx * 0.26, fill: 'none', stroke: '#c0663a', 'stroke-width': 1.5, opacity: 0.5 }));
  }
  for (let i = 0; i < 26; i++) {
    const x = r() * b.w;
    const y = b.y + b.h * (0.2 + r() * 0.78);
    const s = 3 + r() * 9;
    g.append(S('path', { d: `M${x - s} ${y} L${x - s * 0.4} ${y - s * 0.9} L${x + s * 0.6} ${y - s * 0.7} L${x + s} ${y} Z`, fill: '#4a1c10', opacity: 0.8 }));
  }
  // The base: a dome with panels and an antenna, beside the chapter banner.
  const bx = Math.max(34, b.w * 0.14);
  const by = b.y + 150;
  prop(g, bx, by, b.w, [
    S('path', { d: `M${bx - 46} ${by} A46 40 0 0 1 ${bx + 46} ${by} Z`, fill: '#d9dde8', opacity: 0.92 }),
    S('path', { d: `M${bx - 46} ${by} A46 40 0 0 1 ${bx + 46} ${by}`, fill: 'none', stroke: '#9aa3ba', 'stroke-width': 2 }),
    S('rect', { x: bx - 12, y: by - 16, width: 24, height: 16, rx: 3, fill: '#3b4462' }),
    S('line', { x1: bx + 34, y1: by - 18, x2: bx + 34, y2: by - 58, stroke: '#cfd6e6', 'stroke-width': 3 }),
    S('circle', { cx: bx + 34, cy: by - 60, r: 4, fill: world.accent }),
  ]);
}

// ---------- Launch Bay: deep space, stars, a rocket on its tower, a radio dish ----------
function launch(g, b, world, r) {
  for (let i = 0; i < 90; i++) g.append(S('circle', { cx: r() * b.w, cy: b.y + r() * b.h, r: 0.6 + r() * 1.6, fill: '#ffffff', opacity: 0.25 + r() * 0.6 }));
  g.append(S('ellipse', { cx: b.w * 0.7, cy: b.y + b.h * 0.45, rx: b.w * 0.4, ry: b.h * 0.18, fill: '#5a3a9a', opacity: 0.18 }));
  // A rocket on its tower, at the side.
  const rx = b.w - Math.max(34, b.w * 0.12);
  const ry = b.y + b.h * 0.55;
  prop(g, rx, ry, b.w, [
    S('rect', { x: rx - 26, y: ry - 120, width: 8, height: 150, fill: '#4b4f6b' }),
    ...[0, 1, 2, 3].map((k) => S('line', { x1: rx - 26, y1: ry - 110 + k * 34, x2: rx - 6, y2: ry - 94 + k * 34, stroke: '#4b4f6b', 'stroke-width': 3 })),
    S('path', { d: `M${rx} ${ry - 130} Q${rx + 14} ${ry - 104} ${rx + 14} ${ry - 70} V${ry + 10} H${rx - 14} V${ry - 70} Q${rx - 14} ${ry - 104} ${rx} ${ry - 130} Z`, fill: '#eef1f8' }),
    S('path', { d: `M${rx - 14} ${ry - 10} L${rx - 28} ${ry + 18} L${rx - 14} ${ry + 10} Z M${rx + 14} ${ry - 10} L${rx + 28} ${ry + 18} L${rx + 14} ${ry + 10} Z`, fill: world.accent }),
    S('circle', { cx: rx, cy: ry - 78, r: 6, fill: '#3b4462', stroke: world.accent, 'stroke-width': 2 }),
    S('rect', { x: rx - 50, y: ry + 30, width: 100, height: 12, rx: 4, fill: '#2a2d44' }),
  ]);
  // A radio dish on the other side.
  const dx = Math.max(30, b.w * 0.12);
  const dy = b.y + b.h * 0.72;
  prop(g, dx, dy, b.w, [
    S('path', { d: `M${dx - 34} ${dy - 30} Q${dx} ${dy + 6} ${dx + 34} ${dy - 30}`, fill: '#cfd6e6', stroke: '#9aa3ba', 'stroke-width': 2 }),
    S('line', { x1: dx, y1: dy - 12, x2: dx, y2: dy + 26, stroke: '#9aa3ba', 'stroke-width': 4 }),
    S('line', { x1: dx, y1: dy - 12, x2: dx + 16, y2: dy - 40, stroke: '#9aa3ba', 'stroke-width': 2 }),
    S('circle', { cx: dx + 16, cy: dy - 42, r: 3.5, fill: world.accent }),
  ]);
}

// ---------- Python City: Earth at night, buildings with lit windows, trees ----------
function city(g, b, world, r) {
  for (let i = 0; i < 40; i++) g.append(S('circle', { cx: r() * b.w, cy: b.y + r() * b.h * 0.35, r: 0.5 + r() * 1.2, fill: '#ffffff', opacity: 0.2 + r() * 0.4 }));
  const side = (x0, dir) => {
    let x = x0;
    for (let k = 0; k < 4; k++) {
      const bw = 34 + r() * 30;
      const bh = 90 + r() * 170;
      const y = b.y + b.h * (0.28 + k * 0.17);
      const bx = dir > 0 ? x : x - bw;
      g.append(S('rect', { x: bx, y: y - bh, width: bw, height: bh, rx: 3, fill: '#0b2f2c', stroke: '#12453f' }));
      for (let wy = y - bh + 12; wy < y - 10; wy += 16) {
        for (let wx = bx + 6; wx < bx + bw - 8; wx += 11) if (r() > 0.45) g.append(S('rect', { x: wx, y: wy, width: 5, height: 7, fill: r() > 0.85 ? world.accent : '#ffe8a3', opacity: 0.7 }));
      }
      x += dir * (bw + 10);
    }
  };
  side(6, 1);
  side(b.w - 6, -1);
  for (let i = 0; i < 12; i++) {
    const x = r() * b.w;
    const y = b.y + b.h * (0.35 + r() * 0.6);
    g.append(S('rect', { x: x - 2, y: y - 4, width: 4, height: 12, fill: '#2b1d14' }), S('circle', { cx: x, cy: y - 10, r: 9 + r() * 6, fill: '#12614d', opacity: 0.9 }));
  }
}

// ---------- The coming-soon island, floating above the newest chapter ----------
function soon(g, b, uid, defs, label, r) {
  const id = `${uid}-soon`;
  defs.append(S('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, S('stop', { offset: 0, 'stop-color': '#05060d' }), S('stop', { offset: 1, 'stop-color': '#082a2c' })));
  g.append(S('rect', { x: 0, y: b.y, width: b.w, height: b.h + 1, fill: `url(#${id})` }));
  for (let i = 0; i < 50; i++) g.append(S('circle', { cx: r() * b.w, cy: b.y + r() * b.h, r: 0.5 + r() * 1.3, fill: '#ffffff', opacity: 0.2 + r() * 0.5 }));
  const cx = b.w / 2;
  const cy = b.y + b.h * 0.52;
  g.append(
    S('ellipse', { cx, cy: cy + 26, rx: 150, ry: 34, fill: '#1b2440', opacity: 0.9 }),
    S('path', { d: `M${cx - 150} ${cy + 22} Q${cx} ${cy + 130} ${cx + 150} ${cy + 22} Z`, fill: '#141a2e' }),
    S('ellipse', { cx, cy: cy + 18, rx: 150, ry: 28, fill: '#2a3556' }),
    S('text', { x: cx, y: cy + 26, 'text-anchor': 'middle', fill: '#9aa3ba', 'font-size': 17, 'font-weight': 700, 'font-family': 'system-ui, sans-serif', 'letter-spacing': 1.5 }, label),
  );
  for (const [dx, dy, s] of [[-210, -30, 1], [200, -10, 0.8], [-120, 70, 0.6]]) {
    const x = cx + dx;
    const y = cy + dy;
    g.append(S('path', { d: `M${x - 40 * s} ${y} a${22 * s} ${16 * s} 0 0 1 ${30 * s} -${12 * s} a${26 * s} ${20 * s} 0 0 1 ${44 * s} ${4 * s} a${16 * s} ${12 * s} 0 0 1 ${6 * s} ${8 * s} Z`, fill: '#cfd6e6', opacity: 0.12 }));
  }
}
