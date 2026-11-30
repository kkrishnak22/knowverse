// Our own shape kit for the 3D map: the soft, rounded forms that make a stylised world read as
// crafted rather than blocky (every edge catches a little light). Pure geometry builders, no
// materials, so a scene can merge everything that shares a material into one draw call.
//
//   roundedBox(w, h, d, r)        a box with rounded edges and corners, standing on y = 0
//   bevelCylinder(rTop, rBottom, h, bevel)   a cylinder with rounded top and bottom edges, on y = 0
//   domeShell(r, lip)             a half dome with a rounded lip ring, on y = 0
//   quonset(r, length, ribs)      a ribbed half-tube hangar lying along x, on y = 0
//   lattice(w, h, step, bar)      an open truss mast (four posts and cross bars), on y = 0
//
// All of them are centred on x/z, so callers place them by their footprint.

import * as THREE from '../../../vendor/three.js';

/** A box whose edges and corners are rounded with radius r (low-poly bevel: crisp, cheap). */
export function roundedBox(w, h, d, r = 0.08, seg = 2) {
  r = Math.max(0.001, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  const iw = w / 2 - r;
  const id = d / 2 - r;
  const e = 0.0005; // tiny corner arcs; the bevel grows them to radius r
  const shape = new THREE.Shape();
  shape.moveTo(-iw + e, -id);
  shape.lineTo(iw - e, -id);
  shape.absarc(iw - e, -id + e, e, -Math.PI / 2, 0, false);
  shape.lineTo(iw, id - e);
  shape.absarc(iw - e, id - e, e, 0, Math.PI / 2, false);
  shape.lineTo(-iw + e, id);
  shape.absarc(-iw + e, id - e, e, Math.PI / 2, Math.PI, false);
  shape.lineTo(-iw, -id + e);
  shape.absarc(-iw + e, -id + e, e, Math.PI, Math.PI * 1.5, false);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, h - 2 * r),
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: seg,
    curveSegments: seg * 2,
  });
  // Extruded along +z from the shape in x/y: turn it so height runs up y, then stand it on y = 0.
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, r, 0);
  geo.deleteAttribute('uv');
  return geo;
}

/** A turned profile (points from the axis outwards, bottom to top) as a solid of revolution. */
function lathe(points, radial = 32) {
  const geo = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), radial);
  geo.deleteAttribute('uv');
  return geo;
}

/** Points along a quarter circle (centre cx, cy), from angle a0 to a1, for rounded profiles. */
function arc(cx, cy, r, a0, a1, n = 3) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}

/** A cylinder with rounded top and bottom edges (radius `bevel`). */
export function bevelCylinder(rTop, rBottom, h, bevel = 0.06, radial = 32) {
  const b = Math.min(bevel, h / 2 - 0.001, rTop - 0.001, rBottom - 0.001);
  return lathe([
    [0, 0],
    ...arc(rBottom - b, b, b, -Math.PI / 2, 0),
    ...arc(rTop - b, h - b, b, 0, Math.PI / 2),
    [0, h],
  ], radial);
}

/** A half dome of radius r on a short rounded lip ring (the base a dome sits in). */
export function domeShell(r, lip = 0.18, radial = 40) {
  const pts = [[0, 0], ...arc(r + lip - 0.06, 0.06, 0.06, -Math.PI / 2, 0), [r + lip, lip], [r, lip]];
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * (Math.PI / 2);
    pts.push([Math.cos(a) * r, lip + Math.sin(a) * r]);
  }
  return lathe(pts, radial);
}

/** A ribbed half-tube hangar (a Quonset hut) of radius r, lying along x, `ribs` raised bands. */
export function quonset(r, length, ribs = 6) {
  const parts = [];
  // The cylinder's half with x ≥ 0 becomes the upper half once its axis is turned onto x.
  const shell = new THREE.CylinderGeometry(r, r, length, 28, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
  parts.push(shell); // its end caps are the half-disc walls at each end
  for (let i = 0; i <= ribs; i++) {
    const x = -length / 2 + (length * i) / ribs;
    const rib = new THREE.TorusGeometry(r + 0.03, 0.06, 6, 24, Math.PI).rotateY(Math.PI / 2);
    rib.translate(x, 0, 0);
    parts.push(rib);
  }
  return join(parts);
}

/** An open truss mast: four corner posts with cross bars every `step`. */
export function lattice(w, h, step = 1, bar = 0.06) {
  const parts = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(roundedBox(bar * 1.6, h, bar * 1.6, bar * 0.5, 1).translate((sx * w) / 2, 0, (sz * w) / 2));
  for (let y = step; y < h; y += step) {
    parts.push(roundedBox(w, bar, bar, bar * 0.4, 1).translate(0, y, -w / 2), roundedBox(w, bar, bar, bar * 0.4, 1).translate(0, y, w / 2));
    parts.push(roundedBox(bar, bar, w, bar * 0.4, 1).translate(-w / 2, y, 0), roundedBox(bar, bar, w, bar * 0.4, 1).translate(w / 2, y, 0));
  }
  return join(parts);
}

/** Join geometries (positions and normals only) into one. Inputs are disposed. */
export function join(parts) {
  const flat = parts.map((g) => {
    const out = g.index ? g.toNonIndexed() : g;
    if (out !== g) g.dispose();
    if (!out.attributes.normal) out.computeVertexNormals();
    return out;
  });
  const n = flat.reduce((s, g) => s + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  let at = 0;
  for (const g of flat) {
    pos.set(g.attributes.position.array, at * 3);
    nor.set(g.attributes.normal.array, at * 3);
    at += g.attributes.position.count;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return geo;
}
