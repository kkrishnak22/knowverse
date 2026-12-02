// Chapter 1's four lesson scenes on the 3D course map: little funny moments beside pads 01–04,
// each acting out its lesson's idea with a buddy rover (big eyes) and chibi astronauts.
//   1 Instructions: the rover sleeps until an astronaut hands it a strip of command cards.
//   2 Step by step: same cards, different order — one rover reaches the flag, one tips into a crater.
//   3 Its language: a "?" bubble beside a confused rover; the exact command lights three tiles.
//   4 On its own: plan done, RUN pressed, an astronaut relaxes; a tiny bug bumps the rover into a rock.
//
//   buildLessonScenes({ mats, pads, samples, roadHalf }) → { group, geos, footprints }
// Built from the map's own materials, then merged into one mesh per material (few draw calls).
// No text in the world: words stay in the HTML labels and panel.

import * as THREE from '../../../vendor/three.js';
import { roundedBox, bevelCylinder } from './shapes.js';

/** Bake every mesh under `root` into world space and join them into one mesh per material. */
function bakeMerge(root) {
  root.updateMatrixWorld(true);
  const buckets = new Map();
  root.traverse((m) => {
    if (!m.isMesh) return;
    const key = `${m.material.uuid}|${m.castShadow}`;
    if (!buckets.has(key)) buckets.set(key, { mat: m.material, cast: m.castShadow, parts: [] });
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    g.applyMatrix4(m.matrixWorld);
    buckets.get(key).parts.push(g);
  });
  const group = new THREE.Group();
  const geos = [];
  for (const { mat, cast, parts } of buckets.values()) {
    const n = parts.reduce((s, p) => s + p.attributes.position.count, 0);
    const pos = new Float32Array(n * 3);
    const nor = new Float32Array(n * 3);
    let at = 0;
    for (const p of parts) {
      pos.set(p.attributes.position.array, at * 3);
      nor.set(p.attributes.normal.array, at * 3);
      at += p.attributes.position.count;
      p.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    group.add(mesh);
    geos.push(geo);
  }
  return { group, geos };
}

export function buildLessonScenes({ mats, pads, samples, roadHalf }) {
  // Extra materials in the map's palette (the shared ones are reused as they are).
  mats.sceneGlow ||= new THREE.MeshStandardMaterial({ color: '#7cc8ff', emissive: '#4fb4ff', emissiveIntensity: 1.6, roughness: 0.3 });
  mats.sceneGo ||= new THREE.MeshStandardMaterial({ color: '#4fd98b', emissive: '#22b86c', emissiveIntensity: 1.3, roughness: 0.35 });
  mats.sceneHolo ||= new THREE.MeshStandardMaterial({ color: '#bfe6ff', emissive: '#6cc8ff', emissiveIntensity: 1.1, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
  mats.sceneDrop ||= new THREE.MeshStandardMaterial({ color: '#a8e2ff', emissive: '#5fc4ff', emissiveIntensity: 0.5, roughness: 0.15 });
  mats.sceneZ ||= new THREE.MeshStandardMaterial({ color: '#8f7dff', emissive: '#6f5cff', emissiveIntensity: 0.9, roughness: 0.5 });
  mats.scenePlate ||= new THREE.MeshStandardMaterial({ color: '#f3ebe0', roughness: 0.85 });
  mats.sceneRim ||= new THREE.MeshStandardMaterial({ color: '#e9a27f', roughness: 0.6 });
  mats.sceneFlag ||= new THREE.MeshStandardMaterial({ color: '#22b86c', roughness: 0.5, side: THREE.DoubleSide });
  mats.tread ||= new THREE.MeshStandardMaterial({ color: '#2a2d34', roughness: 0.8, flatShading: true });
  mats.sceneShine ||= new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1.2 });

  const root = new THREE.Group();
  const footprints = [];
  const part = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = null) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    if (s) m.scale.set(...s);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const grp = (parent, x = 0, y = 0, z = 0, ry = 0, s = 1) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    g.scale.setScalar(s);
    parent.add(g);
    return g;
  };

  // ---------- characters (they face local +x) ----------
  /** The buddy rover: white body, orange stripe, six wheels, a wide head with two big eyes. */
  function buddy(parent, mood = 'happy', x = 0, z = 0, ry = 0, tilt = [0, 0]) {
    const outer = grp(parent, x, 0, z, ry);
    outer.rotation.x = tilt[0];
    outer.rotation.z = tilt[1];
    const g = grp(outer, 0, 0, 0, -Math.PI / 2); // built facing +x, turned to face the road
    part(g, roundedBox(1.25, 0.42, 0.9, 0.14), mats.white, 0, 0.55, 0);
    part(g, roundedBox(1.28, 0.09, 0.94, 0.04, 1), mats.accentMars, 0, 0.62, 0);
    part(g, roundedBox(0.7, 0.07, 0.72, 0.03, 1), mats.panel, -0.2, 0.8, 0);
    part(g, new THREE.CylinderGeometry(0.045, 0.055, 0.5, 10), mats.metal, 0.35, 1.0, 0);
    const head = grp(g, 0.38, 1.36, 0);
    part(head, roundedBox(0.36, 0.42, 0.78, 0.12), mats.white, 0, 0, 0);
    part(head, roundedBox(0.04, 0.3, 0.66, 0.03, 1), mats.dark, 0.17, 0, 0); // face plate
    for (const ez of [-0.17, 0.17]) {
      if (mood === 'sleep') {
        part(head, new THREE.SphereGeometry(0.14, 16, 10), mats.sceneShine, 0.2, -0.03, ez, 0, 0, 0, [1, 0.28, 1]); // closed eyes: two bright lids
        continue;
      }
      const r = mood === 'panic' ? 0.165 : 0.14;
      part(head, new THREE.SphereGeometry(r, 18, 14), mats.white, 0.2, 0.02, ez);
      if (mood === 'dizzy') part(head, new THREE.TorusGeometry(0.06, 0.02, 6, 16), mats.accentMars, 0.33, 0.02, ez, 0, Math.PI / 2, 0);
      else {
        const pr = mood === 'panic' ? 0.04 : 0.07;
        part(head, new THREE.SphereGeometry(pr, 12, 10), mats.dark, 0.31, mood === 'happy' ? 0.05 : 0.02, ez);
        part(head, new THREE.SphereGeometry(0.022, 8, 6), mats.sceneShine, 0.36, 0.08, ez + 0.03);
      }
    }
    if (mood === 'happy') part(head, new THREE.TorusGeometry(0.09, 0.022, 6, 14, Math.PI), mats.dark, 0.2, -0.13, 0, Math.PI, Math.PI / 2, 0); // smile
    part(g, new THREE.CylinderGeometry(0.018, 0.018, 0.4, 6), mats.metal, -0.42, 1.05, 0.28);
    part(g, new THREE.SphereGeometry(0.07, 10, 8), mats.beacon, -0.42, 1.27, 0.28);
    const wheel = new THREE.CylinderGeometry(0.22, 0.22, 0.17, 14).rotateX(Math.PI / 2);
    for (const wx of [-0.45, 0, 0.45]) for (const wz of [-0.5, 0.5]) {
      part(g, wheel, mats.tread, wx, 0.22, wz);
      part(g, new THREE.CylinderGeometry(0.08, 0.08, 0.19, 10).rotateX(Math.PI / 2), mats.metal, wx, 0.22, wz);
    }
    return g;
  }

  /** A chibi astronaut: white suit, orange belt, metal backpack, big helmet with a navy visor. */
  function astronaut(parent, x = 0, z = 0, ry = 0, { arms = 'down', sit = false, shades = false } = {}) {
    const g = grp(grp(parent, x, sit ? 0.3 : 0, z, ry), 0, 0, 0, -Math.PI / 2);
    if (!sit) for (const lz of [-0.12, 0.12]) part(g, new THREE.CapsuleGeometry(0.1, 0.2, 4, 8), mats.white, 0, 0.2, lz);
    part(g, new THREE.CapsuleGeometry(0.23, 0.24, 6, 12), mats.white, 0, 0.58, 0);
    part(g, new THREE.CylinderGeometry(0.235, 0.235, 0.08, 16), mats.accentMars, 0, 0.55, 0);
    part(g, roundedBox(0.22, 0.4, 0.38, 0.06), mats.metal, -0.24, 0.68, 0);
    const rot = { down: [0.35, -0.35], hold: [-1.25, 1.25], wave: [0.35, 2.7], head: [-2.3, 2.3], up: [-2.7, 2.7] }[arms];
    [-1, 1].forEach((sgn, i) => {
      const a = grp(g, 0, 0.76, 0.28 * sgn);
      a.rotation.x = rot[i];
      part(a, new THREE.CapsuleGeometry(0.075, 0.22, 4, 8), mats.white, 0, -0.17, 0);
    });
    part(g, new THREE.SphereGeometry(0.38, 24, 18), mats.white, 0, 1.18, 0);
    part(g, new THREE.SphereGeometry(0.31, 20, 14), mats.panel, 0.17, 1.18, 0, 0, 0, 0, [0.7, 0.8, 0.95]);
    part(g, new THREE.SphereGeometry(0.045, 8, 6), mats.sceneShine, 0.37, 1.27, -0.09);
    if (shades) part(g, roundedBox(0.08, 0.11, 0.46, 0.03, 1), mats.dark, 0.39, 1.22, 0);
    return g;
  }

  // ---------- props ----------
  function grid(parent, cols, rows, x = 0, z = 0, cell = 0.95) {
    const g = grp(parent, x, 0, z);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      part(g, roundedBox(cell - 0.08, 0.06, cell - 0.08, 0.02, 1), (i + j) % 2 ? mats.curb : mats.padSide, (i - (cols - 1) / 2) * cell, 0.03, (j - (rows - 1) / 2) * cell).castShadow = false;
    }
    return g;
  }
  function letterZ(parent, x, y, z, s) {
    const g = grp(parent, x, y, z, 0, s);
    part(g, new THREE.BoxGeometry(0.5, 0.1, 0.1), mats.sceneZ, 0, 0.25, 0);
    part(g, new THREE.BoxGeometry(0.5, 0.1, 0.1), mats.sceneZ, 0, -0.25, 0);
    part(g, new THREE.BoxGeometry(0.66, 0.1, 0.1), mats.sceneZ, 0, 0, 0, 0, 0, 0.78);
    return g;
  }
  function burst(parent, x, y, z, s = 1) {
    const sh = new THREE.Shape();
    for (let i = 0; i < 16; i++) { const r = i % 2 ? 0.22 : 0.45; const a = (i / 16) * Math.PI * 2; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false });
    part(parent, geo, mats.paint, x, y, z, 0, 0, 0, [s, s, s]);
  }
  function drop(parent, x, y, z, s = 1) {
    part(parent, new THREE.SphereGeometry(0.13, 12, 10), mats.sceneDrop, x, y, z, 0, 0, 0, [s, s * 1.5, s]);
    part(parent, new THREE.ConeGeometry(0.1 * s, 0.16 * s, 10), mats.sceneDrop, x, y + 0.24 * s, z);
  }
  function question(parent, x, y, z, s = 1) {
    const g = grp(parent, x, y, z, 0, s);
    part(g, new THREE.TorusGeometry(0.16, 0.055, 8, 20, Math.PI * 1.4), mats.accentMars, 0, 0.2, 0, 0, 0, -0.6);
    part(g, new THREE.CylinderGeometry(0.055, 0.055, 0.14, 8), mats.accentMars, 0, 0.0, 0);
    part(g, new THREE.SphereGeometry(0.07, 10, 8), mats.accentMars, 0, -0.18, 0);
    return g;
  }

  // ---------- the four scenes ----------
  // Each scene sits right behind its own pad on the far side of the road (away from the camera),
  // turned to follow the road. Scenes are compact (about 3 m along the road before scaling) and
  // go back from the road in depth, so neighbours never touch at this scale.
  const near = (p) => samples.reduce((a, s) => ((s.x - p.x) ** 2 + (s.z - p.z) ** 2 < (a.x - p.x) ** 2 + (a.z - p.z) ** 2 ? s : a));
  const SCALE = 1.7; // a buddy rover ends up about the main rover's size, so faces read at map zoom
  const SET = roadHalf + 1.3 + 1.25 * SCALE; // the scene's front edge stops just behind the kerb
  const sceneAt = (p) => {
    const s = near(p);
    const sgn = s.nz < 0 ? 1 : -1; // the far side is −z (the camera looks from +z)
    const x = p.x + s.nx * sgn * SET;
    const z = p.z + s.nz * sgn * SET;
    footprints.push({ x, z, R: 2.3 * SCALE });
    // local +x runs along the road, local +z points back towards it (and the camera)
    const g = grp(root, x, 0, z, -Math.atan2(s.nz * -sgn, s.nx * -sgn) + Math.PI / 2, SCALE);
    // its own little plot: a pale disc with a soft Mars-orange rim, so each scene reads as one group
    part(g, bevelCylinder(1.72, 1.8, 0.08, 0.03, 48), mats.scenePlate, 0, 0.04, -0.55).castShadow = false;
    part(g, new THREE.TorusGeometry(1.76, 0.05, 6, 64), mats.sceneRim, 0, 0.08, -0.55, Math.PI / 2).castShadow = false;
    return g;
  };

  const [p1, p2, p3, p4] = pads;
  if (p1) { // 1 · Instructions: asleep until it gets the cards
    const g = sceneAt(p1);
    grid(g, 2, 2, 0.35, -0.9, 0.9);
    buddy(g, 'sleep', 0.35, -0.9, -0.35);
    letterZ(g, 0.95, 2.0, -1.3, 0.4);
    letterZ(g, 1.25, 2.5, -1.55, 0.55);
    letterZ(g, 1.6, 3.15, -1.8, 0.72);
    astronaut(g, -1.05, 0.55, 0.75, { arms: 'hold' });
    [0, 1, 2].forEach((i) => part(g, roundedBox(0.34, 0.03, 0.26, 0.02, 1), mats.sceneGlow, -0.62 + i * 0.3, 0.98 + i * 0.06, 0.32 - i * 0.26, -0.25, 0.6, 0.12));
  }
  if (p2) { // 2 · Step by step: right order reaches the flag, wrong order tips into a crater
    const g = sceneAt(p2);
    buddy(g, 'happy', -0.65, 0.45, 0.25);
    part(g, new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8), mats.metal, -1.45, 0.75, 0.15);
    part(g, new THREE.PlaneGeometry(0.6, 0.38), mats.sceneFlag, -1.15, 1.32, 0.15);
    part(g, new THREE.TorusGeometry(0.68, 0.22, 8, 24), mats.rock, 0.85, 0.16, -1.05, Math.PI / 2);
    part(g, new THREE.CircleGeometry(0.65, 24), mats.dark, 0.85, 0.1, -1.05, -Math.PI / 2).castShadow = false;
    buddy(g, 'panic', 0.4, -1.1, 0, [0, -0.45]); // rolled right: its wheels sink into the crater
    drop(g, 0.55, 1.9, -0.75, 1.1);
    for (let i = 0; i < 4; i++) part(g, roundedBox(0.14, 0.02, 0.36, 0.01, 1), mats.dark, 0.1 + i * 0.16, 0.04, 0.55 - i * 0.36, 0, 0.35, 0).castShadow = false; // skid marks
  }
  if (p3) { // 3 · Its language: plain English confuses it, an exact command moves it exactly 3 tiles
    const g = sceneAt(p3);
    astronaut(g, -0.8, 0.65, 0.5, { arms: 'wave' });
    const bubble = grp(g, -0.8, 2.15, 0.6);
    part(bubble, roundedBox(1.0, 0.68, 0.14, 0.12), mats.white, 0, 0, 0);
    part(bubble, new THREE.ConeGeometry(0.13, 0.3, 8), mats.white, 0.12, -0.44, 0, Math.PI, 0, 0.3);
    question(bubble, 0, 0, 0.1, 1);
    buddy(g, 'dizzy', 0.1, -1.5, 0.2);
    [0, 1, 2].forEach((i) => part(g, roundedBox(0.78, 0.05, 0.78, 0.03, 1), mats.sceneGo, 1.0, 0.04, -1.6 + i * 0.85).castShadow = false);
    buddy(g, 'happy', 1.0, 0.1, -0.15);
  }
  if (p4) { // 4 · On its own: RUN pressed, popcorn out; a tiny bug bumps the rover into a rock
    const g = sceneAt(p4);
    part(g, roundedBox(0.85, 0.7, 0.55, 0.08), mats.metal, -0.9, 0.35, -1.45);
    part(g, new THREE.CylinderGeometry(0.16, 0.16, 0.08, 16), mats.sceneGo, -0.9, 0.74, -1.28);
    part(g, new THREE.PlaneGeometry(1.1, 0.8), mats.sceneHolo, -0.9, 1.55, -1.55);
    for (let i = 0; i < 3; i++) part(g, roundedBox(0.62 - i * 0.12, 0.05, 0.02, 0.01, 1), mats.sceneGlow, -0.95, 1.78 - i * 0.2, -1.53);
    const chair = grp(g, -0.95, 0, 0.45, -Math.PI / 2 + 0.55);
    part(chair, roundedBox(0.9, 0.1, 0.6, 0.04), mats.accentMars, 0, 0.3, 0);
    part(chair, roundedBox(0.1, 0.6, 0.6, 0.04), mats.accentMars, -0.42, 0.55, 0, 0, 0, 0.35);
    astronaut(chair, 0.05, 0, Math.PI / 2, { sit: true, shades: true, arms: 'hold' });
    part(chair, new THREE.CylinderGeometry(0.13, 0.1, 0.24, 12), mats.beacon, 0.38, 0.95, 0.18);
    buddy(g, 'dizzy', 0.75, -0.45, -0.45, [0, -0.12]);
    part(g, new THREE.DodecahedronGeometry(0.5, 0), mats.rock, 1.25, 0.32, -1.4);
    const bug = grp(g, 1.2, 0.85, -1.15);
    part(bug, new THREE.SphereGeometry(0.11, 10, 8), mats.dark, 0, 0, 0, 0, 0, 0, [1.3, 0.8, 1]);
    for (const lz of [-0.08, 0.08]) part(bug, new THREE.CylinderGeometry(0.012, 0.012, 0.16, 4), mats.dark, 0.08, 0.1, lz, 0, 0, -0.5);
    burst(g, 1.0, 1.35, -0.95, 0.85);
  }

  const { group, geos } = bakeMerge(root);
  return { group, geos, footprints };
}
