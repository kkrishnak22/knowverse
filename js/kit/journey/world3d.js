// The journey map's 3D world: a pale Mars plain with a paved road winding across it, a stone pad
// for every level, each chapter's buildings beside its stretch of road (Mars Base, Launch Bay,
// Python City), and the rover parked at the learner's level.
//
//   await createWorld(host, { chapters, onPick, onHover, onRender }) → world
//     world.setStates({ id: 'done' | 'next' | 'skipped' | 'ahead' })   colour the pads
//     world.select(id, { fly })        lift a pad and (optionally) glide the camera to it
//     world.park(id)                   put the rover beside a pad
//     world.drive(fromId, toId)        the rover drives along the road (resolves on arrival)
//     world.setInset({ right, bottom }) room the panels cover, so pads centre in what is left
//     world.project(id) → { x, y, on } where a pad's label goes on screen (CSS px)
//     world.dispose()
//
// It draws only when something changed (the shared frame loop goes idle otherwise) and honours
// reduced motion (no glides).
// It is built in a few short steps that hand control back to the browser in between, and its
// shaders are prepared in the background, so the page never freezes while the world appears.

import * as THREE from '../../../vendor/three.js';
import { frameLoop, ACTIVE, IDLE } from '../../engine/loop.js';
import { easeFactor, clamp, Inertia } from '../../engine/camera.js';
import { createNoise, rng, smoothstep } from '../rover/noise.js';
import { worldLayout } from './layout.js';
import { roundedBox, bevelCylinder, domeShell, quonset, lattice } from './shapes.js';
import { buildLessonScenes } from './scenes3d.js';

const reduced = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// A pale, sunlit Mars: warm white sand, soft stone, white buildings. One small palette.
const C = {
  sky: '#efe8e1',
  sand: '#e6d8c8',
  sandLight: '#f0e7dc',
  sandDark: '#cdb8a2',
  paver: '#f7f3ee',
  joint: '#cbbfb1',
  curb: '#e2d8cb',
  stone: '#ece6dd',
  white: '#f6f3ee',
  metal: '#c8ccd3',
  panel: '#2c3a55',
};
export const STATE_COLORS = { done: '#22b86c', next: '#2f6df0', skipped: '#f29a1c', ahead: '#aeb4be' };
const PAD_R = 1.55;
const ROAD_HALF = 1.7;
const ZONE_PAD = 4;
const VIEW = { pol: 0.88, az: 0.42, fov: 16 };
const LENS = Math.tan((30 * Math.PI) / 360) / Math.tan((VIEW.fov * Math.PI) / 360); // distance factor vs a 30° lens

/** A paving-stone texture (drawn once on a canvas): staggered slabs with soft joints. */
function paverTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const r = rng(7);
  g.fillStyle = '#968878';
  g.fillRect(0, 0, 256, 256);
  const rows = 4;
  for (let y = 0; y < rows; y++) {
    const off = y % 2 ? 64 : 0;
    for (let x = -1; x < 2; x++) {
      const shade = 200 + Math.round(r() * 16);
      g.fillStyle = `rgb(${shade + 6},${shade},${shade - 8})`;
      g.fillRect(x * 128 + off + 3, y * 64 + 3, 122, 58);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** A soft round shadow (dark centre fading out), drawn once: laid under objects so they sit on the ground. */
function blobTexture(rgb = '0,0,0') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, `rgba(${rgb},1)`);
  grad.addColorStop(0.45, `rgba(${rgb},0.55)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** A fade from solid to clear across a strip (u = 0 to 1), for soft edge shadows and worn tracks. */
function fadeTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 4;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 64, 0);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** A vertical strip along the road samples at one side offset, from height y0 to y1 (a kerb's face). */
function wall(samples, off, y0, y1) {
  const pos = [];
  const idx = [];
  samples.forEach((sm, i) => {
    const x = sm.x + sm.nx * off;
    const z = sm.z + sm.nz * off;
    pos.push(x, y0, z, x, y1, z);
    if (i) {
      const k = i * 2;
      idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** A level number painted on a pad (drawn once per pad on a small canvas). */
function numberTexture(n) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#353b47';
  g.font = '800 64px system-ui, -apple-system, Segoe UI, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(n).padStart(2, '0'), 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Sand grain: speckles and soft wind ripples, light grey so it only shades the ground's colours. */
function sandTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const img = g.createImageData(256, 256);
  const r = rng(21);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      // Ripples run across the wind (tileable: whole waves per tile), with grain on top.
      const ripple = Math.sin(((x + y) / 256) * Math.PI * 2 * 9 + Math.sin((x / 256) * Math.PI * 2 * 2) * 1.4);
      const v = 236 + ripple * 7 + (r() - 0.5) * 22 + (r() < 0.012 ? -40 : 0);
      const i = (y * 256 + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, v));
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Patchy drifts of sand along a strip (u across, v along): an alpha map, drawn once. */
function driftTexture() {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 256;
  const g = c.getContext('2d');
  const r = rng(33);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 16, 256);
  for (let i = 0; i < 26; i++) {
    const y = r() * 256;
    const h = 8 + r() * 30;
    const grad = g.createLinearGradient(0, 0, 16, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.6, `rgba(255,255,255,${0.4 + r() * 0.5})`);
    grad.addColorStop(1, 'rgba(255,255,255,0.9)');
    g.fillStyle = grad;
    g.beginPath();
    g.ellipse(10, y, 7, h / 2, 0, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** A strip along the road samples between two side offsets (metres from the middle). */
function ribbon(samples, a, b, y, vScale = 1) {
  const pos = [];
  const uv = [];
  const idx = [];
  samples.forEach((s, i) => {
    pos.push(s.x + s.nx * a, y, s.z + s.nz * a, s.x + s.nx * b, y, s.z + s.nz * b);
    uv.push(0, s.d / vScale, 1, s.d / vScale);
    if (i) {
      const k = i * 2;
      idx.push(k - 2, k - 1, k, k - 1, k + 1, k); // counter-clockwise from above, so the strip faces up
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Image-based light from a soft warm sky, so white walls and glass pick up gentle reflections. */
function skyEnvironment(renderer) {
  const scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 32, 16);
  const colors = [];
  const top = new THREE.Color('#fffaf3');
  const mid = new THREE.Color('#f3e6d6');
  const low = new THREE.Color('#c9a888');
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 10;
    const c = y > 0 ? mid.clone().lerp(top, y) : mid.clone().lerp(low, Math.min(1, -y * 2));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(scene, 0.04).texture;
  pmrem.dispose();
  geo.dispose();
  return env;
}

/**
 * The learner's rover on the map, about 2.4 m long: white body, rocker legs and six wheels, a mast
 * with its camera head, a power unit at the back and a dish. Around 40 simple parts, so it costs
 * almost nothing to draw. (The 200,000-triangle NASA model is kept for the Mission Control game,
 * where the rover fills the screen; here it is only ~60 px tall.)
 */
function mapRover(mats) {
  mats.roverLamp ||= new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff1c8', emissiveIntensity: 2.2 });
  const g = new THREE.Group();
  const geos = [];
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    geos.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  // Body and deck
  add(roundedBox(1.3, 0.4, 1.85, 0.1), mats.white, 0, 0.66, 0);
  add(roundedBox(1.2, 0.06, 1.62, 0.025, 1), mats.panel, 0, 1.06, 0.06); // solar deck
  for (const zz of [-0.4, 0, 0.4]) add(new THREE.BoxGeometry(1.16, 0.012, 0.025), mats.white, 0, 1.125, 0.06 + zz); // cell lines
  add(new THREE.BoxGeometry(0.025, 0.012, 1.56), mats.white, 0, 1.125, 0.06);
  add(roundedBox(1.34, 0.1, 1.5, 0.04, 1), mats.accentMars, 0, 0.84, 0.05); // stripe along both sides
  add(new THREE.BoxGeometry(1.34, 0.08, 0.5), mats.dark, 0, 0.7, -0.72);
  // Power unit at the back, with fins
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 14), mats.dark, 0, 1.12, 1.05, Math.PI / 2.6);
  for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.03, 0.5, 0.5), mats.metal, 0, 1.12, 1.05, Math.PI / 2.6, (i * Math.PI) / 4);
  // Mast and camera head
  add(new THREE.CylinderGeometry(0.05, 0.06, 0.95, 10), mats.white, 0.42, 1.55, -0.68);
  add(new THREE.BoxGeometry(0.46, 0.2, 0.24), mats.white, 0.42, 2.06, -0.7);
  for (const dx of [-0.1, 0.1]) add(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12), mats.dark, 0.42 + dx, 2.06, -0.84, Math.PI / 2);
  // Dish
  add(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 20), mats.white, -0.38, 1.22, 0.25, 0.5, 0, 0.3);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), mats.metal, -0.38, 1.12, 0.25);
  // Headlights at the front and a small beacon on the mast
  for (const dx of [-0.4, 0.4]) add(new THREE.SphereGeometry(0.08, 10, 8), mats.roverLamp, dx, 0.82, -0.95);
  // Arm folded at the front
  add(new THREE.BoxGeometry(0.08, 0.08, 0.7), mats.metal, -0.35, 0.82, -1.1);
  add(new THREE.BoxGeometry(0.2, 0.18, 0.2), mats.white, -0.35, 0.82, -1.45);
  // Legs (rocker and bogie) and six wheels
  // Faceted tyres read as treads; flat shading gives each facet its own highlight.
  mats.tread ||= new THREE.MeshStandardMaterial({ color: '#2a2d34', roughness: 0.8, flatShading: true });
  const wheel = new THREE.CylinderGeometry(0.27, 0.27, 0.24, 14).rotateZ(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(0.1, 0.1, 0.26, 10).rotateZ(Math.PI / 2);
  geos.push(wheel, hub);
  for (const sx of [-1, 1]) {
    const x = sx * 0.8;
    add(new THREE.BoxGeometry(0.07, 0.07, 1.25), mats.metal, x, 0.62, -0.1, -0.12);
    add(new THREE.BoxGeometry(0.07, 0.07, 0.95), mats.metal, x, 0.5, 0.48, 0.32);
    for (const z of [-0.78, 0, 0.78]) {
      const w = new THREE.Mesh(wheel, mats.tread);
      w.position.set(x, 0.27, z);
      w.castShadow = true;
      const hb = new THREE.Mesh(hub, mats.metal);
      hb.position.copy(w.position);
      g.add(w, hb);
      add(new THREE.BoxGeometry(0.06, 0.32, 0.06), mats.metal, x, 0.43, z);
    }
  }
  g.userData.geos = geos;
  return g;
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * Join a group's meshes into one mesh per material (positions baked in). Hundreds of small
 * buildings become a handful of draw calls, which makes the first frame and every frame cheaper.
 * Returns the new geometries; the old ones are disposed.
 */
function mergeByMaterial(group) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  for (const m of [...group.children]) {
    if (!m.isMesh) continue;
    const key = `${m.material.uuid}|${m.castShadow}|${m.renderOrder}`;
    if (!buckets.has(key)) buckets.set(key, { mat: m.material, cast: m.castShadow, order: m.renderOrder, parts: [] });
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    buckets.get(key).parts.push(g);
    group.remove(m);
  }
  const made = [];
  for (const { mat, cast, order, parts } of buckets.values()) {
    const n = parts.reduce((sum, p) => sum + p.attributes.position.count, 0);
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
    mesh.renderOrder = order;
    group.add(mesh);
    made.push(geo);
  }
  return made;
}

export async function createWorld(host, { chapters, onPick, onHover, onRender }) {
  const layout = worldLayout(chapters);
  const pads = layout.pads;
  const padOf = new Map(pads.map((p) => [p.id, p]));

  // ---------- renderer, scene, light ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.className = 'jw-canvas';
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.sky);
  // No fog: the cities and the highway stay crisp to the edge of the view.
  scene.environment = skyEnvironment(renderer);
  scene.environmentIntensity = 0.3;
  const camera = new THREE.PerspectiveCamera(VIEW.fov, 1, 2, 170 * LENS);
  // Ambient occlusion: soft darkening in corners and where things meet the ground (the screen-space
  // pass three.js ships). Wide screens only: a phone keeps the plain render for speed. Like every
  // frame here, it runs only when something changed.
  const useAO = host.clientWidth >= 700;
  let composer = null;
  let ssao = null;
  if (useAO) {
    composer = new THREE.EffectComposer(renderer);
    composer.addPass(new THREE.RenderPass(scene, camera));
    ssao = new THREE.SSAOPass(scene, camera, 1, 1);
    // Distances are fractions of the camera's depth range: about 0.06 m to 6 m here.
    ssao.kernelRadius = 3;
    ssao.minDistance = 0.0002;
    ssao.maxDistance = 0.02;
    composer.addPass(ssao);
    composer.addPass(new THREE.OutputPass());
  }

  const sun = new THREE.DirectionalLight('#ffe4bd', 3.7);
  sun.castShadow = true;
  const SHADOW_RES = 2048; // 4096 looked crisper but cost 267 ms to warm and dropped frames while moving
  sun.shadow.mapSize.set(SHADOW_RES, SHADOW_RES);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 180 }); // wide enough for the zoomed-out view
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 1.1;
  // Warm against cool gives depth: the shadow sides pick up blue, the lit sides stay warm.
  const coolFill = new THREE.DirectionalLight('#7a95ff', 1.2);
  coolFill.position.set(24, 16, -18);
  scene.add(sun, sun.target, coolFill, new THREE.HemisphereLight('#bfd0ff', '#9a7353', 0.28));
  const SUN_OFFSET = new THREE.Vector3(-30, 36, 26);

  // Shared materials (disposed at the end).
  const mats = {
    white: new THREE.MeshStandardMaterial({ color: C.white, roughness: 0.5, metalness: 0.02 }),
    stone: new THREE.MeshStandardMaterial({ color: C.stone, roughness: 0.82 }),
    stoneTop: new THREE.MeshStandardMaterial({ color: '#fbfaf8', roughness: 0.38 }),
    metal: new THREE.MeshStandardMaterial({ color: C.metal, roughness: 0.35, metalness: 0.7 }),
    dark: new THREE.MeshStandardMaterial({ color: '#2a2d34', roughness: 0.7, metalness: 0.2 }),
    panel: new THREE.MeshStandardMaterial({ color: '#23365e', roughness: 0.2, metalness: 0.7 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#e8f4f8', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.32, envMapIntensity: 1.4, depthWrite: false }),
    plant: new THREE.MeshStandardMaterial({ color: '#5fa86a', roughness: 0.8 }),
    curb: new THREE.MeshStandardMaterial({ color: '#f5f1eb', roughness: 0.8 }),
    rock: new THREE.MeshStandardMaterial({ color: '#cfb497', roughness: 0.95, flatShading: true }),
    geodesic: new THREE.MeshStandardMaterial({ color: C.white, roughness: 0.45, flatShading: true }),
    // One strong colour per chapter over a pale world (Mars Base, Launch Bay, Python City).
    accentMars: new THREE.MeshStandardMaterial({ color: '#f25a2c', roughness: 0.42 }),
    accentLaunch: new THREE.MeshStandardMaterial({ color: '#2563f0', roughness: 0.38 }),
    dimMars: new THREE.MeshStandardMaterial({ color: '#d9a693', roughness: 0.5 }),
    dimLaunch: new THREE.MeshStandardMaterial({ color: '#9fb1d8', roughness: 0.5 }),
    dimCity: new THREE.MeshStandardMaterial({ color: '#95c9c2', roughness: 0.5 }),
    accentCity: new THREE.MeshStandardMaterial({ color: '#0fb3a2', roughness: 0.38 }),
    navy: new THREE.MeshStandardMaterial({ color: '#1f2a44', roughness: 0.5, metalness: 0.2 }),
    window: new THREE.MeshStandardMaterial({ color: '#25344f', roughness: 0.15, metalness: 0.6, emissive: '#8fd3ff', emissiveIntensity: 0.32 }),
    concrete: new THREE.MeshStandardMaterial({ color: '#e6e1da', roughness: 0.9 }),
    path: new THREE.MeshStandardMaterial({ color: '#cbb89e', roughness: 0.95 }),
    paintWhite: new THREE.MeshStandardMaterial({ color: '#fbfaf7', roughness: 0.7 }),
    padSide: new THREE.MeshStandardMaterial({ color: '#b9bec7', roughness: 0.7, metalness: 0.1 }),
    curbWall: new THREE.MeshStandardMaterial({ color: '#a99c8b', roughness: 0.9, side: THREE.DoubleSide }),
    paint: new THREE.MeshStandardMaterial({ color: '#f2b33d', roughness: 0.7 }),
    beacon: new THREE.MeshStandardMaterial({ color: '#ff5a3c', emissive: '#ff3b1f', emissiveIntensity: 1.4 }),
  };
  const textures = [];
  const geos = new Set();
  const keep = (geo) => (geos.add(geo), geo);
  let into = scene; // where mesh() puts things (the buildings go into a group that is merged)
  const mesh = (geo, mat, x = 0, y = 0, z = 0, parent = into) => {
    const m = new THREE.Mesh(keep(geo), mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  await pause();
  // ---------- the road ----------
  const b = layout.bounds;
  const r0 = layout.route[0] || [0, 0];
  const r1 = layout.route.at(-1) || [0, 0];
  const lead = [new THREE.Vector3(r0[0] - 55, 0, r0[1] - 7), new THREE.Vector3(r0[0] - 16, 0, r0[1] - 1)];
  const tail = [new THREE.Vector3(r1[0] + 16, 0, r1[1] + 1), new THREE.Vector3(r1[0] + 55, 0, r1[1] + 7)];
  const curve = new THREE.CatmullRomCurve3([...lead, ...layout.route.map(([x, z]) => new THREE.Vector3(x, 0, z)), ...tail], false, 'centripetal');
  const total = curve.getLength();
  const samples = [];
  const N = Math.max(60, Math.round(total / 0.35));
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const pt = curve.getPointAt(u);
    const tan = curve.getTangentAt(u);
    samples.push({ x: pt.x, z: pt.z, nx: -tan.z, nz: tan.x, d: u * total });
  }
  // Where on the road (0–1) each pad sits, so the rover can drive from one to another.
  const padU = pads.map((p) => {
    let best = 0;
    let bestD = Infinity;
    samples.forEach((s, i) => {
      const d = (s.x - p.x) ** 2 + (s.z - p.z) ** 2;
      if (d < bestD) (bestD = d), (best = i / N);
    });
    return best;
  });
  const paver = paverTexture();
  textures.push(paver);
  const roadMat = new THREE.MeshStandardMaterial({ map: paver, roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -1 });
  mats.road = roadMat;
  /** Samples (with sideways normals) along a list of [x, z] points. */
  const sampleAlong = (points) => {
    const c = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    const len = c.getLength();
    const n = Math.max(8, Math.round(len / 0.35));
    const out = [];
    for (let i = 0; i <= n; i++) { const u = i / n; const pt = c.getPointAt(u); const tan = c.getTangentAt(u); out.push({ x: pt.x, z: pt.z, nx: -tan.z, nz: tan.x, d: u * len }); }
    return out;
  };
  const fronts = layout.cities.map((c) => sampleAlong(c.front));
  for (const sm of [samples, ...fronts]) mesh(ribbon(sm, -ROAD_HALF, ROAD_HALF, sm === samples ? 0.05 : 0.048, ROAD_HALF * 2), roadMat).castShadow = false;
  // A raised kerb on both sides (top, inner and outer face) and a soft shadow where it meets the sand.
  const fade = fadeTexture();
  textures.push(fade);
  mats.edgeShadow = new THREE.MeshBasicMaterial({ color: '#5a3d22', alphaMap: fade, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  const driftTex = driftTexture();
  textures.push(driftTex);
  mats.drift = new THREE.MeshStandardMaterial({ color: C.sandLight, alphaMap: driftTex, transparent: true, roughness: 1, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  mats.dust = new THREE.MeshBasicMaterial({ color: '#f4e4cc', alphaMap: fade, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 });
  mats.track = new THREE.MeshBasicMaterial({ color: '#7a5634', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
  const KERB = 0.26;
  // the front halves keep their kerbs clear of the junctions with the highway
  const kerbed = [samples, ...fronts.map((sm) => sm.filter((q) => q.d > 2.4 && q.d < sm.at(-1).d - 2.4))];
  for (const samples of kerbed) for (const side of [-1, 1]) {
    const a0 = side * ROAD_HALF;
    const a1 = side * (ROAD_HALF + KERB);
    mesh(ribbon(samples, Math.min(a0, a1), Math.max(a0, a1), 0.22), mats.curb).castShadow = false;
    mesh(wall(samples, a0, 0.05, 0.22), mats.curbWall).castShadow = false;
    mesh(wall(samples, a1, -0.05, 0.22), mats.curbWall).castShadow = false;
    const e0 = side * (ROAD_HALF + KERB);
    const e1 = side * (ROAD_HALF + KERB + 0.9);
    // Sand blown over the kerb top in patches (heavier on the outer edge).
    const drift = mesh(ribbon(samples, side * (ROAD_HALF + 0.02), side * (ROAD_HALF + KERB), 0.226, 7), mats.drift);
    drift.castShadow = drift.receiveShadow = false;
    const dust = mesh(ribbon(samples, side * (ROAD_HALF + KERB + 0.15), side * (ROAD_HALF + KERB + 1.6), 0.015, 1), mats.dust);
    dust.castShadow = dust.receiveShadow = false;
    const shadowStrip = mesh(ribbon(samples, e0, e1, 0.02, 1), mats.edgeShadow);
    shadowStrip.castShadow = shadowStrip.receiveShadow = false;
  }

  // ---------- the ground: soft dunes, flat where the road and buildings stand ----------
  const noise = createNoise(11);
  const W = b.x1 - b.x0 + 200;
  const D = 240;
  const ground = new THREE.PlaneGeometry(W, D, Math.round(W / 1.6), Math.round(D / 1.6)).rotateX(-Math.PI / 2);
  ground.translate((b.x0 + b.x1) / 2, 0, 0);
  const gp = ground.attributes.position;
  const colors = new Float32Array(gp.count * 3);
  const cSand = new THREE.Color(C.sand);
  const cLight = new THREE.Color(C.sandLight);
  const cDark = new THREE.Color(C.sandDark);
  // Each chapter's ground has its own tint, blended softly where chapters meet.
  const zoneTints = [new THREE.Color('#e0b496'), new THREE.Color('#cbc6c0'), new THREE.Color('#ece5dc')];
  const tintAt = (x) => {
    let wsum = 0;
    const out = new THREE.Color(0, 0, 0);
    layout.zones.forEach((zn, i) => {
      const mid = (zn.x0 + zn.x1) / 2;
      const half = (zn.x1 - zn.x0) / 2 + 8;
      const w = Math.max(0, 1 - Math.abs(x - mid) / (half + 10)) ** 2;
      if (w > 0) (out.r += zoneTints[i % 3].r * w, out.g += zoneTints[i % 3].g * w, out.b += zoneTints[i % 3].b * w, (wsum += w));
    });
    return wsum > 0 ? out.multiplyScalar(1 / wsum) : null;
  };
  const tmp = new THREE.Color();
  const coarse = samples.filter((_, i) => i % 4 === 0);
  // Distance outside the nearest city platform (negative inside): a rounded rectangle.
  const PLATE_R = 4;
  const cityDist = (x, z) => {
    let best = Infinity;
    for (const c of layout.cities) {
      const qx = Math.abs(x - c.cx) - (c.halfW - PLATE_R);
      const qz = Math.abs(z - c.cz) - (c.halfD - PLATE_R);
      best = Math.min(best, Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - PLATE_R);
    }
    return best;
  };
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i);
    const z = gp.getZ(i);
    let dRoad = Infinity;
    for (const s of coarse) dRoad = Math.min(dRoad, (s.x - x) ** 2 + (s.z - z) ** 2);
    dRoad = Math.sqrt(dRoad);
    const dune = noise.fbm2(x * 0.03, z * 0.045, 4) * 3.2 + noise.fbm2(x * 0.15, z * 0.15, 3) * 0.3;
    const flat = smoothstep(ROAD_HALF + 1, ROAD_HALF + 9, dRoad);
    // The sand dips around each city so its platform stands up; the highway stays on a causeway.
    const dc = cityDist(x, z);
    const dip = 1 - smoothstep(0.4, 10, dc);
    const corridor = 1 - smoothstep(ROAD_HALF + 0.8, ROAD_HALF + 4, dRoad);
    const yBase = (dune + 0.6) * flat - 0.02;
    gp.setY(i, dc < 0 ? -0.4 : yBase + (-1.6 - yBase) * dip * (1 - corridor));
    const k = noise.fbm2(x * 0.08 + 40, z * 0.08, 3) * 0.5 + 0.5;
    const patch = smoothstep(0.1, 0.45, noise.fbm2(x * 0.03 - 70, z * 0.045 + 15, 3)); // broad darker fields
    tmp.copy(cSand);
    const tint = tintAt(x);
    if (tint) tmp.lerp(tint, 0.45);
    tmp.lerp(cLight, k * 0.6).lerp(cDark, Math.min(0.55, Math.max(0, -dune) * 0.2 + patch * 0.42) * flat);
    colors.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  ground.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  const sandTex = sandTexture();
  sandTex.repeat.set(W / 7, D / 7);
  textures.push(sandTex);
  const groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: sandTex, roughness: 0.96 });
  mats.ground = groundMat;
  const groundMesh = mesh(ground, groundMat);
  groundMesh.castShadow = false;

  await pause();
  // ---------- pads ----------
  const padGeo = keep(bevelCylinder(PAD_R, PAD_R + 0.16, 0.4, 0.1, 56).translate(0, -0.18, 0));
  const topGeo = keep(bevelCylinder(PAD_R - 0.14, PAD_R - 0.14, 0.06, 0.02, 56).translate(0, -0.02, 0));
  const ringGeo = keep(new THREE.RingGeometry(PAD_R - 0.72, PAD_R - 0.3, 56).rotateX(-Math.PI / 2));
  const numGeo = keep(new THREE.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2));
  const lipGeo = keep(new THREE.TorusGeometry(PAD_R - 0.18, 0.085, 8, 56).rotateX(Math.PI / 2));
  const haloGeo = keep(new THREE.RingGeometry(PAD_R + 0.25, PAD_R + 0.6, 56).rotateX(-Math.PI / 2));
  const glowGeo = keep(new THREE.PlaneGeometry(PAD_R * 5.2, PAD_R * 5.2).rotateX(-Math.PI / 2));
  const glowTex = blobTexture('255,255,255');
  textures.push(glowTex);
  const padParts = new Map();
  const pickables = [];
  for (const p of pads) {
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    const base = mesh(padGeo, mats.padSide, 0, 0.18, 0, g);
    const lip = mesh(lipGeo, [mats.accentMars, mats.accentLaunch, mats.accentCity][p.chapter % 3], 0, 0.405, 0, g);
    lip.castShadow = false;
    const numTex = numberTexture(p.index + 1);
    textures.push(numTex);
    const num = new THREE.Mesh(numGeo, new THREE.MeshStandardMaterial({ map: numTex, transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    num.position.y = 0.432;
    num.rotation.y = VIEW.az; // upright as the camera sees it
    g.add(num);
    mesh(topGeo, mats.stoneTop, 0, 0.38, 0, g);
    const ringMat = new THREE.MeshStandardMaterial({ color: STATE_COLORS.ahead, roughness: 0.4, emissive: STATE_COLORS.ahead, emissiveIntensity: 0 });
    const ring = mesh(ringGeo, ringMat, 0, 0.425, 0, g);
    ring.castShadow = false;
    const haloMat = new THREE.MeshBasicMaterial({ color: STATE_COLORS.next, transparent: true, opacity: 0, depthWrite: false });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.y = 0.07;
    g.add(halo);
    // A soft light pool around the picked pad (additive, so it reads as glow on the sand).
    const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: STATE_COLORS.next, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.y = 0.06;
    g.add(glow);
    base.userData.id = p.id;
    pickables.push(base);
    scene.add(g);
    padParts.set(p.id, { g, ringMat, haloMat, glowMat, lip, chapter: p.chapter % 3, base: 0, lift: 0, liftGoal: 0, picked: false });
  }

  // ---------- buildings, one look per chapter ----------
  const r = rng(5);
  const roadDist = (x, z) => {
    let d = Infinity;
    for (const sm of coarse) d = Math.min(d, (sm.x - x) ** 2 + (sm.z - z) ** 2);
    return Math.sqrt(d);
  };
  /** A building lot beside this chapter's road on side `s` (±1): its whole cluster (radius R) clear of the road. */
  const taken = []; // building footprints: { x, z, R }
  const lot = (zone, k, s, R = 7) => {
    const x = zone.x0 + (zone.x1 - zone.x0) * k;
    const near = coarse.reduce((a, p) => (Math.abs(p.x - x) < Math.abs(a.x - x) ? p : a));
    let z = near.z + s * (ROAD_HALF + R);
    while (roadDist(x, z) < ROAD_HALF + R + 0.6) z += s * 0.5;
    const spot = { x, z: z + s * r() * 1.5 };
    taken.push({ x: spot.x, z: spot.z, R: R + 1.5 });
    return spot;
  };
  // Every piece is our own rounded shape (./shapes.js), so edges catch light like a crafted model.
  const at = (geo, mat, x, y, z, ry = 0) => {
    const m = mesh(geo, mat, x, y, z);
    m.rotation.y = ry;
    return m;
  };
  // Soft dark ovals under objects (contact shading), drawn later as one instanced mesh.
  const blobs = [];
  const blob = (x, z, rx, rz = rx, k = 1) => blobs.push({ x, z, rx, rz, k });
  /** Painted dashes around a rectangle on the ground (a parking bay or a yard). */
  const bay = (x, z, w, d, mat = mats.paint) => {
    const dash = 0.55;
    const gap = 0.35;
    for (const [len, horiz, ox, oz] of [[w, true, 0, -d / 2], [w, true, 0, d / 2], [d, false, -w / 2, 0], [d, false, w / 2, 0]]) {
      const n = Math.max(1, Math.floor((len + gap) / (dash + gap)));
      const used = n * dash + (n - 1) * gap;
      for (let i = 0; i < n; i++) {
        const t = -used / 2 + dash / 2 + i * (dash + gap);
        const m = at(roundedBox(horiz ? dash : 0.09, 0.02, horiz ? 0.09 : dash, 0.008, 1), mat, x + ox + (horiz ? t : 0), 0.02, z + oz + (horiz ? 0 : t));
        m.castShadow = false;
      }
    }
  };
  /** A concrete walkway from a building to the road, with painted edges. */
  const walkway = (x, z) => {
    let best = null;
    let bd = Infinity;
    for (const sm of coarse) {
      const d = (sm.x - x) ** 2 + (sm.z - z) ** 2;
      if (d < bd) (bd = d), (best = sm);
    }
    const dx = best.x - x;
    const dz = best.z - z;
    const len = Math.sqrt(bd) - ROAD_HALF - 0.3;
    if (len < 1.5) return;
    const ang = Math.atan2(dz, dx);
    const ux = dx / Math.sqrt(bd);
    const uz = dz / Math.sqrt(bd);
    const m = mesh(roundedBox(len, 0.06, 1.1, 0.03, 1), mats.path, x + ux * len / 2, 0.01, z + uz * len / 2);
    m.rotation.y = -ang;
    m.castShadow = false;
  };
  const plinth = (x, z, rad) => (blob(x, z, rad + 0.9), at(bevelCylinder(rad, rad + 0.12, 0.32, 0.08, 40), mats.concrete, x, 0, z));
  /** A round habitat: dome on a plinth, a dark window band, an airlock facing the road, an antenna. */
  const habitat = (x, z, rad, s, acc) => {
    plinth(x, z, rad + 0.3);
    at(domeShell(rad, 0.2), mats.white, x, 0.3, z);
    at(bevelCylinder(rad * 0.97, rad * 0.97, 0.3, 0.05, 40), mats.window, x, 0.3 + rad * 0.32, z);
    at(bevelCylinder(rad + 0.03, rad + 0.03, 0.16, 0.04, 40), acc, x, 0.36, z);
    const dz = z - s * (rad + 0.5);
    at(roundedBox(1.3, 1.5, 1.6, 0.16), mats.white, x, 0.3, dz);
    at(roundedBox(0.8, 1.0, 0.12, 0.05), mats.dark, x, 0.36, dz - s * 0.8);
    at(roundedBox(1.36, 0.2, 1.66, 0.06), acc, x, 1.45, dz);
    at(bevelCylinder(0.05, 0.06, 1.6, 0.02, 8), mats.metal, x + rad * 0.45, 0.3 + rad * 0.85, z);
    at(new THREE.SphereGeometry(0.13, 12, 8), mats.beacon, x + rad * 0.45, 0.3 + rad * 0.85 + 1.65, z);
    // Small details: vent boxes and a pipe on the plinth, ribs on every other dome.
    for (const a of [0.9, 2.2]) at(roundedBox(0.45, 0.35, 0.45, 0.07, 1), mats.metal, x + Math.cos(a + s) * (rad + 0.1), 0.3, z + Math.sin(a + s) * (rad + 0.1));
    at(bevelCylinder(0.08, 0.08, rad * 1.2, 0.03, 8).rotateZ(Math.PI / 2), mats.metal, x - rad * 0.6, 0.45, z + s * (rad * 0.65));
    if (rad > 1.8 && r() < 0.6) for (let i = 0; i < 4; i++) at(new THREE.TorusGeometry(rad * 0.995, 0.035, 5, 40, Math.PI).rotateY((i * Math.PI) / 4), mats.white, x, 0.5, z);
  };
  /** A ribbed rover hangar along the road, its door at one end, bollards in the accent colour. */
  const hangar = (x, z, acc) => {
    blob(x, z, 4.2, 3.0);
    bay(x - 4.6, z, 2.4, 3.6, mats.paintWhite);
    at(roundedBox(6.4, 0.25, 4.6, 0.08), mats.concrete, x, 0, z);
    at(quonset(1.9, 5.2, 7), mats.white, x, 0.25, z);
    at(roundedBox(0.12, 1.9, 2.4, 0.05), mats.dark, x - 2.62, 0.25, z);
    at(new THREE.TorusGeometry(1.98, 0.11, 8, 28, Math.PI).rotateY(Math.PI / 2), acc, x - 2.55, 0.25, z); // a coloured arch around the door
    for (const dz of [-1.7, 1.7]) at(bevelCylinder(0.13, 0.15, 0.7, 0.05, 12), acc, x - 3.4, 0.25, z + dz);
  };
  const greenhouse = (x, z, rad) => {
    plinth(x, z, rad + 0.2);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      at(new THREE.ConeGeometry(0.35, 1 + r() * 0.8, 8), mats.plant, x + Math.cos(a) * rad * 0.5, 0.75 + r() * 0.2, z + Math.sin(a) * rad * 0.5);
    }
    const glass = at(new THREE.SphereGeometry(rad, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), mats.glass, x, 0.32, z);
    glass.castShadow = false;
    glass.renderOrder = 2;
    at(bevelCylinder(rad + 0.04, rad + 0.04, 0.12, 0.03, 40), mats.white, x, 0.3, z);
  };
  const tube = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az);
    const m = mesh(bevelCylinder(0.42, 0.42, len, 0.08, 18).rotateZ(-Math.PI / 2), mats.white, ax, 0.75, az);
    m.rotation.y = -Math.atan2(bz - az, bx - ax);
  };
  /** Rows of solar panels: navy cells in white frames, on posts, tilted to the sun. */
  const solar = (x, z, rows = 3) => {
    for (let i = 0; i < rows; i++) {
      const zz = z + i * 1.7;
      at(bevelCylinder(0.06, 0.07, 0.75, 0.02, 8), mats.metal, x, 0, zz);
      const frame = at(roundedBox(2.7, 0.07, 1.35, 0.03, 1), mats.white, x, 0.75, zz);
      frame.rotation.x = -0.35;
      const cells = at(roundedBox(2.5, 0.05, 1.18, 0.02, 1), mats.panel, x, 0.79, zz);
      cells.rotation.x = -0.35;
    }
  };
  /** A truss mast with a dish and a beacon on top. */
  const commsTower = (x, z, h = 6.5) => {
    blob(x, z, 1.4);
    at(roundedBox(1.6, 0.25, 1.6, 0.08), mats.concrete, x, 0, z);
    at(lattice(0.8, h, 0.8, 0.07), mats.metal, x, 0.25, z);
    const d = at(new THREE.SphereGeometry(0.9, 24, 8, 0, Math.PI * 2, 0, 1.0), mats.white, x + 0.5, h - 0.2, z);
    d.rotation.z = -1.1;
    at(new THREE.SphereGeometry(0.16, 12, 8), mats.beacon, x, h + 0.45, z);
  };
  const dish = (x, z, size = 1.4) => {
    blob(x, z, 1.3);
    at(roundedBox(1.4, 0.25, 1.4, 0.08), mats.concrete, x, 0, z);
    at(bevelCylinder(0.14, 0.2, 1.7, 0.05, 12), mats.metal, x, 0.25, z);
    const d = at(new THREE.SphereGeometry(size, 28, 10, 0, Math.PI * 2, 0, 0.9), mats.white, x, 1.9 + size * 0.6, z);
    d.rotation.x = Math.PI * 0.78;
  };
  /** Stacked crates and canisters in the chapter colour: a supply yard. */
  const cargo = (x, z, acc) => {
    blob(x + 0.4, z + 0.5, 3.0, 2.0, 0.8);
    bay(x + 0.5, z + 0.55, 5.4, 3.0, mats.paintWhite);
    for (let i = 0; i < 5; i++) {
      const cx = x + (i % 3) * 1.15 - 1.15;
      const cz = z + Math.floor(i / 3) * 1.15;
      at(roundedBox(1, 0.8, 1, 0.08), i % 2 ? mats.white : acc, cx, 0, cz, (r() - 0.5) * 0.3);
      if (i < 2) at(roundedBox(1, 0.8, 1, 0.08), i ? acc : mats.white, cx, 0.8, cz, (r() - 0.5) * 0.4);
    }
    for (let i = 0; i < 3; i++) {
      at(bevelCylinder(0.34, 0.34, 1.15, 0.08, 16), mats.white, x + 2.3, 0, z + i * 0.8 - 0.4);
      at(bevelCylinder(0.36, 0.36, 0.16, 0.03, 16), acc, x + 2.3, 0.75, z + i * 0.8 - 0.4);
    }
  };
  /** A launch pad: concrete disc with a painted ring, the rocket, and its gantry tower. */
  const launchPad = (x, z, acc) => {
    blob(x, z, 4.2);
    at(bevelCylinder(3, 3.2, 0.4, 0.1, 48), mats.concrete, x, 0, z);
    const ring = at(new THREE.RingGeometry(2.3, 2.55, 48).rotateX(-Math.PI / 2), mats.paint, x, 0.41, z);
    ring.castShadow = false;
    at(bevelCylinder(0.8, 0.8, 6.2, 0.1, 32), mats.white, x, 0.4, z);
    at(bevelCylinder(0.06, 0.8, 2.1, 0.05, 32), mats.white, x, 6.6, z);
    at(bevelCylinder(0.83, 0.83, 0.5, 0.06, 32), acc, x, 4.9, z);
    at(bevelCylinder(0.83, 0.83, 0.25, 0.04, 32), mats.navy, x, 1.0, z);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      at(roundedBox(0.14, 1.5, 1.0, 0.05), mats.navy, x + Math.cos(a) * 0.95, 0.4, z + Math.sin(a) * 0.95, -a);
    }
    at(lattice(1.1, 8.8, 1.0, 0.08), mats.metal, x + 2.1, 0.4, z);
    at(roundedBox(1.5, 0.22, 0.36, 0.06), acc, x + 1.35, 6.8, z);
  };
  const tank = (x, z, acc) => {
    blob(x, z, 1.6);
    for (const dx of [-0.7, 0.7]) at(bevelCylinder(0.1, 0.12, 1.1, 0.03, 8), mats.metal, x + dx, 0, z);
    at(new THREE.SphereGeometry(1.15, 28, 16), mats.white, x, 1.9, z);
    at(bevelCylinder(1.17, 1.17, 0.22, 0.04, 28), acc, x, 1.8, z);
  };
  /** A low control bunker: rounded block, a dark window band facing the road, a coloured roof edge. */
  const bunker = (x, z, s, acc) => {
    blob(x, z, 3.2, 2.2);
    bay(x, z - s * 2.6, 4.2, 1.6, mats.paintWhite);
    at(roundedBox(4.4, 1.9, 2.8, 0.35), mats.white, x, 0, z);
    at(roundedBox(3.4, 0.45, 0.1, 0.05), mats.window, x, 1.0, z - s * 1.42);
    at(roundedBox(4.5, 0.18, 2.9, 0.08), acc, x, 1.7, z);
    at(roundedBox(0.9, 0.5, 0.9, 0.12), mats.metal, x + 1.2, 1.88, z);
  };
  /** A city tower: stacked rounded blocks that step back, window bands, a coloured crown. */
  /** A round city tower: stacked rounded drums with window rings and a coloured cap. */
  const roundTower = (x, z, h, acc) => {
    at(bevelCylinder(1.5, 1.55, 0.3, 0.08, 32), mats.concrete, x, 0, z);
    at(bevelCylinder(1.15, 1.2, h, 0.2, 32), mats.white, x, 0.3, z);
    for (let by = 1.1; by < h - 0.4; by += 1.1) at(bevelCylinder(1.18, 1.18, 0.16, 0.05, 32), mats.window, x, by, z);
    at(bevelCylinder(1.25, 1.25, 0.22, 0.06, 32), acc, x, h + 0.3, z);
    at(bevelCylinder(0.04, 0.05, 1.4, 0.02, 6), mats.metal, x + 0.4, h + 0.5, z);
    at(new THREE.SphereGeometry(0.1, 10, 8), mats.beacon, x + 0.4, h + 1.95, z);
  };
  const tower = (x, z, h, acc) => {
    if (roadDist(x, z) < ROAD_HALF + 2.4) return; // never on the road, wherever it curves
    blob(x, z, 2.3);
    if (r() < 0.3) return roundTower(x, z, h, acc);
    at(roundedBox(2.9, 0.3, 2.9, 0.1), mats.concrete, x, 0, z);
    let y = 0.3;
    let w = 2.5;
    const tiers = h > 6 ? 3 : 2;
    const strips = r() < 0.45;
    for (let t = 0; t < tiers; t++) {
      const th = (h / tiers) * (t === 0 ? 1.2 : 0.9);
      at(roundedBox(w, th, w, 0.22), mats.white, x, y, z);
      // Glass: thin bands on the lower tier of some towers, tall window strips on the others.
      if (t === 0 && strips) for (const sx of [-0.28, 0.28]) at(roundedBox(w * 0.22, th * 0.7, w + 0.04, 0.06, 1), mats.window, x + sx * w, y + th * 0.15, z);
      else for (let by = y + 0.7; by < y + th - 0.5; by += 1.25) at(roundedBox(w + 0.03, 0.14, w + 0.03, 0.06, 1), mats.window, x, by, z);
      y += th;
      w *= 0.78;
    }
    at(roundedBox(w * 1.2, 0.24, w * 1.2, 0.08), acc, x, y, z);
    // Rooftop details: an air unit, a water tank, sometimes an antenna.
    at(roundedBox(0.5, 0.4, 0.5, 0.08), mats.metal, x + w * 0.2, y + 0.24, z - w * 0.2);
    at(bevelCylinder(0.22, 0.22, 0.45, 0.05, 12), mats.white, x - w * 0.25, y + 0.24, z + w * 0.2);
    if (h > 6) at(bevelCylinder(0.04, 0.05, 1.6, 0.02, 6), mats.metal, x, y + 0.24, z);
  };

  const props = new THREE.Group();
  scene.add(props);
  into = props;
  const accents = [mats.accentMars, mats.accentLaunch, mats.accentCity];
  /** A small city plaza: a paved slab with a painted border, planters, a bench row and a lamp. */
  const plaza = (x, z, acc) => {
    if (roadDist(x, z) < ROAD_HALF + 2.6) return;
    blob(x, z, 3.2, 2.4, 0.8);
    at(roundedBox(5.2, 0.12, 3.8, 0.05), mats.concrete, x, 0, z);
    bay(x, z, 4.6, 3.2, acc);
    for (const [dx, dz] of [[-1.6, -0.9], [1.6, 0.9]]) {
      at(bevelCylinder(0.55, 0.6, 0.45, 0.08, 18), mats.white, x + dx, 0.12, z + dz);
      for (let i = 0; i < 3; i++) at(new THREE.ConeGeometry(0.22, 0.7 + r() * 0.3, 7), mats.plant, x + dx + (i - 1) * 0.22, 0.85, z + dz + (r() - 0.5) * 0.2);
    }
    for (const dx of [-0.6, 0.6]) at(roundedBox(0.9, 0.22, 0.35, 0.06, 1), acc, x + dx, 0.12, z - 1.2);
    at(bevelCylinder(0.05, 0.06, 2.0, 0.02, 8), mats.metal, x + 1.9, 0.12, z - 1.3);
    at(new THREE.SphereGeometry(0.14, 12, 8), mats.paintWhite, x + 1.9, 2.2, z - 1.3);
  };
  /** A painted landing circle: an outer ring, a dashed inner ring and a cross. */
  const landingCircle = (x, z, rad, mat) => {
    at(new THREE.RingGeometry(rad - 0.16, rad, 48).rotateX(-Math.PI / 2), mat, x, 0.025, z).castShadow = false;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      at(roundedBox(0.4, 0.02, 0.1, 0.01, 1), mat, x + Math.cos(a) * rad * 0.62, 0.02, z + Math.sin(a) * rad * 0.62, -a + Math.PI / 2).castShadow = false;
    }
    at(roundedBox(rad * 0.7, 0.02, 0.16, 0.01, 1), mat, x, 0.02, z).castShadow = false;
    at(roundedBox(0.16, 0.02, rad * 0.7, 0.01, 1), mat, x, 0.02, z).castShadow = false;
  };
  /** A cable run on the ground between two points: a dark rounded line with small clamps. */
  const cable = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az);
    const ang = -Math.atan2(bz - az, bx - ax);
    const m = mesh(bevelCylinder(0.07, 0.07, len, 0.02, 8).rotateZ(-Math.PI / 2), mats.navy, ax, 0.07, az);
    m.rotation.y = ang;
    for (let t = 1; t < len; t += 1.6) at(roundedBox(0.18, 0.1, 0.22, 0.03, 1), mats.metal, ax + ((bx - ax) * t) / len, 0, az + ((bz - az) * t) / len, ang);
  };
  /** One landmark per chapter, standing back from the road. */
  const landmark = (kind, x, z, s, acc) => {
    if (kind === 0) {
      // Base headquarters: a large dome with two window rings, a tall flag mast.
      plinth(x, z, 3.7);
      at(domeShell(3.4, 0.25), mats.white, x, 0.3, z);
      for (const yy of [0.9, 1.9]) at(bevelCylinder(3.4 * Math.cos(Math.asin(Math.min(0.95, yy / 3.4))) * 0.985, 3.4 * Math.cos(Math.asin(Math.min(0.95, (yy + 0.32) / 3.4))) * 0.985, 0.32, 0.04, 48), mats.window, x, 0.55 + yy - 0.3, z);
      at(bevelCylinder(0.07, 0.08, 6.5, 0.03, 8), mats.metal, x + 3.6, 0, z - s * 1.2);
      at(roundedBox(1.3, 0.75, 0.05, 0.02, 1), acc, x + 4.3, 5.4, z - s * 1.2);
      landingCircle(x - 6.2, z + s * 0.5, 2.4, mats.paintWhite);
    } else if (kind === 1) {
      // A heavy launch tower: the tallest rocket, with two side boosters.
      launchPad(x, z, acc);
      for (const dz of [-1.1, 1.1]) {
        at(bevelCylinder(0.38, 0.38, 3.8, 0.08, 20), mats.white, x - 0.2, 0.4, z + dz);
        at(bevelCylinder(0.04, 0.38, 1.0, 0.03, 20), mats.white, x - 0.2, 4.2, z + dz);
      }
      landingCircle(x + 6.4, z - s * 0.4, 2.2, mats.paint);
    } else {
      // The city spire: a tall round tower with a needle and a coloured crown.
      roundTower(x, z, 13, acc);
      at(bevelCylinder(0.05, 0.25, 3.2, 0.03, 12), mats.metal, x, 13.6, z);
      landingCircle(x + 4.6, z + s * 0.4, 1.8, mats.paintWhite);
    }
  };
  // ---------- cities: one raised platform per chapter, its loop road on top, a gate at the exit ----------
  mats.plateLow ||= new THREE.MeshStandardMaterial({ color: '#9aa1ad', roughness: 0.85 });
  mats.gateLamp ||= new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff1c8', emissiveIntensity: 2 });
  const plateShape = (hw, hd, rad) => {
    const sh = new THREE.Shape();
    sh.moveTo(-hw + rad, -hd);
    sh.lineTo(hw - rad, -hd); sh.quadraticCurveTo(hw, -hd, hw, -hd + rad);
    sh.lineTo(hw, hd - rad); sh.quadraticCurveTo(hw, hd, hw - rad, hd);
    sh.lineTo(-hw + rad, hd); sh.quadraticCurveTo(-hw, hd, -hw, hd - rad);
    sh.lineTo(-hw, -hd + rad); sh.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
    return sh;
  };
  for (const c of layout.cities) {
    await pause(); // one city per step
    const kind = c.index % 3;
    const acc = accents[kind];
    // the platform: a pale top slab over a darker layer, standing out of the dipped sand
    const top = keep(new THREE.ExtrudeGeometry(plateShape(c.halfW, c.halfD, PLATE_R), { depth: 0.7, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 2, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(c.cx, -0.83, c.cz));
    const low = keep(new THREE.ExtrudeGeometry(plateShape(c.halfW + 0.3, c.halfD + 0.3, PLATE_R + 0.3), { depth: 1.1, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelSegments: 2, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(0, -2.1, 0).translate(c.cx, 0, c.cz));
    mats.plateTop ||= new THREE.MeshStandardMaterial({ color: '#e2cfb8', roughness: 0.9 });
    const plate = new THREE.Mesh(top, [mats.plateTop, mats.padSide]);
    const base = new THREE.Mesh(low, [mats.plateLow, mats.plateLow]);
    plate.receiveShadow = base.receiveShadow = true;
    plate.castShadow = base.castShadow = true;
    scene.add(plate, base);
    taken.push({ x: c.cx, z: c.cz, R: Math.hypot(c.halfW, c.halfD) * 0.92 });
    // the gate over the exit spur: two pillars and an arch in the chapter's colour (the quiz checkpoint)
    const { x: gx, z: gz } = c.gate;
    const GW = ROAD_HALF + 0.75;
    for (const dx of [-1, 1]) at(roundedBox(0.7, 2.6, 0.7, 0.14), mats.white, gx + dx * GW, 0, gz);
    at(new THREE.TorusGeometry(GW, 0.32, 12, 32, Math.PI), acc, gx, 2.6, gz);
    for (let i = 0; i < 5; i++) { const t = ((i + 0.5) / 5) * Math.PI; at(new THREE.SphereGeometry(0.11, 10, 8), mats.gateLamp, gx + Math.cos(t) * GW, 2.6 + Math.sin(t) * GW, gz + 0.32); }
    // Buildings on the platform, clear of the loop and both spurs (which run along x = cx ± A).
    // Tall ones stand on the side away from the camera (−z) so they never hide a pad; the camera side
    // gets only low ones. For a city on the far side, −z is behind its pads; on the near side, it is
    // between the loop and the highway.
    const A = c.A;
    const B = c.B;
    const behind = c.cz - B - 6; // the tall row, behind the loop
    const nearZ = c.cz + B + 5; // low things on the camera side
    const sideL = [c.cx - A - 5.6, c.cz];
    const sideR = [c.cx + A + 5.6, c.cz];
    const scenesBehind = kind === 0 && c.side < 0; // chapter 1 keeps its back for the lesson scenes
    const row = [];
    for (let x = c.cx - A + 3; x <= c.cx + A - 3 + 1e-6; x += 4.6) row.push(x);
    // the camera side: a row of low pieces in the chapter's look, so the platform never looks bare
    const lowRow = [];
    for (let x = c.cx - A + 2.5; x <= c.cx + A - 2.5 + 1e-6; x += 5.5) lowRow.push(x);
    lowRow.forEach((x, i) => {
      const z = nearZ + (i % 2) * 1.2;
      if (kind === 0) [() => solar(x - 1, z - 1, 2), () => cargo(x, z, acc), () => landingCircle(x, z, 1.6, mats.paintWhite)][i % 3]();
      else if (kind === 1) [() => landingCircle(x, z, 1.8, mats.paintWhite), () => cargo(x, z, acc), () => solar(x - 1, z - 1, 2)][i % 3]();
      else plaza(x, z, acc);
    });
    if (kind === 0) {
      greenhouse(c.cx, c.cz, 2.2);
      habitat(sideL[0], scenesBehind ? c.cz + B + 1 : sideL[1], 2.1, 1, acc);
      // with the lesson scenes behind, the right side's pieces move forward, clear of scene 4
      const rz = scenesBehind ? c.cz + B + 2 : sideR[1];
      habitat(sideR[0], rz - 1.5, 1.5, 1, acc);
      dish(sideR[0] + 0.5, rz + 3.5, 1.2);
      if (!scenesBehind) row.forEach((x, i) => (i % 2 ? greenhouse(x, behind, 1.6) : habitat(x, behind, 1.8, 1, acc)));
    } else if (kind === 1) {
      landingCircle(c.cx, c.cz, 2.4, mats.paintWhite);
      cargo(c.cx + 3.2, c.cz + 0.6, acc);
      bunker(...sideL, 1, acc);
      tank(...sideR, acc);
      // the rocket in the middle of the tall row, fuel tanks and a comms tower either side
      launchPad(c.cx, behind - 0.5, acc);
      commsTower(row[0], behind, 6);
      tank(row[1] ?? c.cx - 4.5, behind, acc);
      tank(row.at(-1), behind, acc);
    } else {
      plaza(c.cx, c.cz, acc);
      row.forEach((x, i) => tower(x, behind + (i % 2) * 0.8, 3.5 + r() * 5, acc));
      tower(...sideL, 6, acc);
      tower(...sideR, 4.5, acc);
    }
  }
  // Chapter 1's four funny lesson scenes beside pads 01–04 (./scenes3d.js).
  const lessonScenes = buildLessonScenes({ mats, pads: pads.filter((p) => p.chapter === 0), samples, roadHalf: ROAD_HALF });
  lessonScenes.geos.forEach(keep);
  taken.push(...lessonScenes.footprints);
  scene.add(lessonScenes.group);
  into = scene;
  await pause();
  const before = [...props.children].map((m) => m.geometry);
  mergeByMaterial(props).forEach(keep);
  for (const geo of before) (geos.delete(geo), geo.dispose());

  await pause();
  // Small lights along the road's edges, alternating sides (one instanced mesh each for post and lamp).
  const postGeo = keep(new THREE.CylinderGeometry(0.09, 0.12, 0.7, 10));
  const lampGeo = keep(new THREE.SphereGeometry(0.13, 12, 8));
  mats.lamp = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffe2b0', emissiveIntensity: 1.2 });
  const postSpots = [];
  for (let d = 3, k = 0; d < total - 3; d += 5.5, k++) {
    const sm = samples[Math.round((d / total) * N)];
    if (pads.some((p) => (p.x - sm.x) ** 2 + (p.z - sm.z) ** 2 < (PAD_R + 1.4) ** 2)) continue; // keep clear of the pads
    const off = (k % 2 ? 1 : -1) * (ROAD_HALF + 0.55);
    postSpots.push([sm.x + sm.nx * off, sm.z + sm.nz * off]);
  }
  const posts = new THREE.InstancedMesh(postGeo, mats.white, postSpots.length);
  const lamps = new THREE.InstancedMesh(lampGeo, mats.lamp, postSpots.length);
  postSpots.forEach(([x, z], i) => {
    posts.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0.35, z));
    lamps.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0.78, z));
  });
  posts.castShadow = true;
  scene.add(posts, lamps);

  await pause();
  // Craters: a raised rim with a darker floor (one instanced mesh each), kept clear of the road and buildings.
  const craterRim = keep(new THREE.LatheGeometry([[0, -0.02], [0.72, -0.05], [0.9, 0.06], [1.02, 0.1], [1.25, 0], [1.4, -0.03]].map(([a, b2]) => new THREE.Vector2(a, b2)), 28));
  const craterFloor = keep(new THREE.CircleGeometry(0.85, 24).rotateX(-Math.PI / 2));
  mats.craterFloor = new THREE.MeshStandardMaterial({ color: C.sandDark, roughness: 1 });
  const craterSpots = [];
  for (let tries = 0; tries < 300 && craterSpots.length < 40; tries++) {
    const cx = b.x0 - 20 + r() * (b.x1 - b.x0 + 40);
    const cz = -40 + r() * 80;
    const sc = 0.8 + r() ** 2 * 2.6;
    if (roadDist(cx, cz) < ROAD_HALF + 3 + sc * 1.4) continue;
    if (!taken.every((t) => (t.x - cx) ** 2 + (t.z - cz) ** 2 > (t.R + sc * 1.4) ** 2)) continue;
    craterSpots.push([cx, cz, sc]);
  }
  const rims = new THREE.InstancedMesh(craterRim, mats.ground, craterSpots.length);
  const floors = new THREE.InstancedMesh(craterFloor, mats.craterFloor, craterSpots.length);
  craterSpots.forEach(([cx, cz, sc], i) => {
    rims.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(cx, 0, cz), new THREE.Quaternion(), new THREE.Vector3(sc, sc * 0.8, sc)));
    floors.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(cx, -0.01, cz), new THREE.Quaternion(), new THREE.Vector3(sc, 1, sc)));
  });
  rims.receiveShadow = floors.receiveShadow = true;
  scene.add(rims, floors);
  // Ground colour for the rims comes from the ground's vertex colours: give the lathe a matching tint.
  const rimColors = new Float32Array(craterRim.attributes.position.count * 3);
  const rimTint = new THREE.Color(C.sand);
  for (let i = 0; i < rimColors.length; i += 3) rimColors.set([rimTint.r, rimTint.g, rimTint.b], i);
  craterRim.setAttribute('color', new THREE.BufferAttribute(rimColors, 3));

  // Small props in the open sand: marker flags in the chapter colour and supply drums.
  const flagPole = keep(bevelCylinder(0.035, 0.04, 1.6, 0.015, 6));
  const flagCloth = keep(roundedBox(0.55, 0.32, 0.03, 0.012, 1).translate(0.3, 1.2, 0));
  const drum = keep(bevelCylinder(0.28, 0.28, 0.7, 0.05, 12));
  const propSpots = [];
  for (const t of taken) {
    if (t.R < 4) continue; // small fillers get no yard of their own
    // Try a few spots just outside the building's footprint; keep the first that is clear.
    for (let k = 0; k < 6; k++) {
      const a = r() * Math.PI * 2;
      const px = t.x + Math.cos(a) * (t.R + 0.6);
      const pz = t.z + Math.sin(a) * (t.R + 0.6);
      if (roadDist(px, pz) < ROAD_HALF + 2.2) continue;
      if (!taken.every((o) => o === t || (o.x - px) ** 2 + (o.z - pz) ** 2 > o.R ** 2)) continue;
      propSpots.push([px, pz]);
      break;
    }
  }
  // The chapter a spot belongs to (past either end of the road: the nearest end chapter).
  const zoneOf = (px) => {
    const i = layout.zones.findIndex((zn) => px >= zn.x0 - ZONE_PAD && px <= zn.x1 + ZONE_PAD);
    return i >= 0 ? i : px > layout.zones.at(-1).x1 ? layout.zones.length - 1 : 0;
  };
  const flagSpots = propSpots.map(([px, pz]) => [px - 0.55, pz - 0.3]);
  const drumSpots = propSpots;
  const poles = new THREE.InstancedMesh(flagPole, mats.metal, flagSpots.length);
  const cloths = new THREE.InstancedMesh(flagCloth, mats.white, flagSpots.length);
  const accentList = [mats.accentMars, mats.accentLaunch, mats.accentCity].map((m) => m.color);
  flagSpots.forEach(([px, pz], i) => {
    const mtx = new THREE.Matrix4().compose(new THREE.Vector3(px, 0, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6.28, 0)), new THREE.Vector3(1, 1, 1));
    poles.setMatrixAt(i, mtx);
    cloths.setMatrixAt(i, mtx);
    cloths.setColorAt(i, accentList[zoneOf(px) % 3]);
    blob(px, pz, 0.5, 0.5, 0.8);
  });
  const drums = new THREE.InstancedMesh(drum, mats.white, drumSpots.length * 2);
  drumSpots.forEach(([px, pz], i) => {
    drums.setMatrixAt(i * 2, new THREE.Matrix4().makeTranslation(px, 0, pz));
    drums.setMatrixAt(i * 2 + 1, new THREE.Matrix4().makeTranslation(px + 0.62, 0, pz + 0.18));
    drums.setColorAt(i * 2, accentList[zoneOf(px) % 3]);
    drums.setColorAt(i * 2 + 1, new THREE.Color('#ffffff'));
    blob(px + 0.3, pz + 0.1, 0.9, 0.6, 0.9);
  });
  for (const m of [poles, cloths, drums]) m.castShadow = m.receiveShadow = true;
  scene.add(poles, cloths, drums);

  await pause();
  // Gravel: many tiny stones scattered across the sand (one instanced mesh, no shadows: cheap).
  const pebble = keep(new THREE.IcosahedronGeometry(0.12, 0));
  const gravel = new THREE.InstancedMesh(pebble, mats.rock, 900);
  let gn = 0;
  for (let tries = 0; tries < 3000 && gn < gravel.count; tries++) {
    const gx = b.x0 - 20 + r() * (b.x1 - b.x0 + 40);
    const gz = -30 + r() * 60;
    if (roadDist(gx, gz) < ROAD_HALF + 0.6) continue;
    const sc = 0.5 + r() * 1.4;
    gravel.setMatrixAt(gn++, new THREE.Matrix4().compose(new THREE.Vector3(gx, 0.02, gz), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)), new THREE.Vector3(sc, sc * 0.6, sc)));
  }
  gravel.count = gn;
  gravel.receiveShadow = true;
  scene.add(gravel);

  // Contact shading: one instanced mesh of soft ovals under pads and buildings.
  const blobTex = blobTexture();
  textures.push(blobTex);
  mats.blob = new THREE.MeshBasicMaterial({ map: blobTex, color: '#3b2614', transparent: true, opacity: 0.56, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  for (const p of pads) blob(p.x, p.z, PAD_R + 0.8);
  const blobGeo = keep(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2));
  const shades = new THREE.InstancedMesh(blobGeo, mats.blob, blobs.length);
  blobs.forEach((o, i) => shades.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(o.x, 0.03, o.z), new THREE.Quaternion(), new THREE.Vector3(o.rx * o.k, 1, o.rz * o.k))));
  shades.renderOrder = 1;
  scene.add(shades);

  await pause();
  // Rocks in natural clusters (one instanced mesh), never on the road or in a building's footprint.
  const rockGeo = keep(new THREE.DodecahedronGeometry(0.5, 0));
  const rocks = new THREE.InstancedMesh(rockGeo, mats.rock, 860);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const clear = (x, z, pad) => roadDist(x, z) > ROAD_HALF + pad && taken.every((t) => (t.x - x) ** 2 + (t.z - z) ** 2 > t.R ** 2);
  let placed = 0;
  for (let tries = 0; tries < 1400 && placed < rocks.count - 8; tries++) {
    // Most clusters in the band the camera sees (within ~26 m of the road), a few further out.
    const cx = b.x0 - 24 + r() * (b.x1 - b.x0 + 48);
    const cz = r() < 0.65 ? -26 + r() * 52 : -44 + r() * 88;
    if (!clear(cx, cz, 3.5)) continue;
    const n = 3 + Math.floor(r() * 6);
    for (let i = 0; i < n && placed < rocks.count; i++) {
      const x = cx + (r() - 0.5) * 3;
      const z = cz + (r() - 0.5) * 3;
      const sc = (i === 0 ? 0.9 + r() * 0.9 : 0.2 + r() ** 2 * 0.7);
      q.setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3));
      m4.compose(new THREE.Vector3(x, sc * 0.18, z), q, new THREE.Vector3(sc, sc * 0.7, sc));
      rocks.setMatrixAt(placed++, m4);
    }
  }
  rocks.count = placed;
  rocks.castShadow = rocks.receiveShadow = true;
  scene.add(rocks);

  // ---------- the rover ----------
  const rover = new THREE.Group();
  const roverParts = mapRover(mats);
  roverParts.userData.geos.forEach((geo) => geos.add(geo));
  roverParts.scale.setScalar(1.42);
  rover.add(roverParts);
  scene.add(rover);
  let roverU = null; // where on the road the rover is (0–1)
  let disposed = false;

  // ---------- camera state ----------
  const cam = { x: pads[0]?.x ?? 0, z: pads[0]?.z ?? 0, r: 64 * LENS, rGoal: 64 * LENS }; // far enough to see a whole city and the highway
  const inset = { right: 0, bottom: 0 };
  let width = 1;
  let height = 1;
  let flight = null;
  let drive = null;
  let dirty = true;
  const inertia = new Inertia({ friction: 320 });
  const INERTIA_SCALE = 40;

  // A tall, narrow screen (a phone) stands further back, so it sees as much road as a wide one.
  let fit = 1;
  const minR = () => 30 * fit * LENS;
  const maxR = () => 120 * fit * LENS;
  const clampTarget = () => {
    cam.x = clamp(cam.x, b.x0, b.x1);
    cam.z = clamp(cam.z, b.z0 + 2, b.z1 - 2);
  };

  function placeCamera() {
    const { pol, az } = VIEW;
    camera.position.set(cam.x + cam.r * Math.sin(pol) * Math.sin(az), cam.r * Math.cos(pol), cam.z + cam.r * Math.sin(pol) * Math.cos(az));
    camera.lookAt(cam.x, 0, cam.z);
    // Keep the shadow box around what is on screen, snapped to its texels so shadows never shimmer.
    const step = 96 / SHADOW_RES;
    const tx = Math.round(cam.x / step) * step;
    const tz = Math.round(cam.z / step) * step;
    sun.target.position.set(tx, 0, tz);
    sun.position.set(tx + SUN_OFFSET.x, SUN_OFFSET.y, tz + SUN_OFFSET.z);
  }

  function resize() {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    renderer.setSize(width, height, false);
    if (composer) (composer.setPixelRatio(renderer.getPixelRatio()), composer.setSize(width, height));
    camera.aspect = width / height;
    const free = Math.max(1, width - inset.right) / Math.max(1, height - inset.bottom);
    const nextFit = clamp(1.3 / free, 1, 1.9);
    cam.r *= nextFit / fit;
    cam.rGoal *= nextFit / fit;
    fit = nextFit;
    // Centre pads in the part of the screen the panels leave free.
    camera.setViewOffset(width, height, inset.right * 0.82, inset.bottom / 2, width, height);
    camera.updateProjectionMatrix();
    cam.rGoal = clamp(cam.rGoal, minR(), maxR());
    cam.r = clamp(cam.r, minR(), maxR());
    dirty = true;
    ticker.wake();
  }

  /** Move the view by screen pixels (right/down), whatever way the camera faces. */
  function panScreen(dx, dy) {
    const k = cam.r / 900;
    const { az } = VIEW;
    cam.x += (Math.cos(az) * dx + Math.sin(az) * dy) * k;
    cam.z += (-Math.sin(az) * dx + Math.cos(az) * dy) * k;
    clampTarget();
    dirty = true;
  }

  const v = new THREE.Vector3();
  /** A point in the world on screen, in CSS px (`on` is false when it is off screen). */
  function projectPoint(x, y, z) {
    v.set(x, y, z).project(camera);
    return { x: (v.x * 0.5 + 0.5) * width, y: (-v.y * 0.5 + 0.5) * height, on: v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15 };
  }
  /** Where a pad's label belongs on screen (just above the pad). */
  function project(id) {
    const p = padOf.get(id);
    if (!p) return { x: 0, y: 0, on: false };
    return projectPoint(p.x, 2.6 + (padParts.get(id)?.lift || 0), p.z); // high enough to clear the pad at the zoomed-out view
  }
  function roverScreen() {
    v.set(rover.position.x, 1.6, rover.position.z).project(camera);
    return { x: (v.x * 0.5 + 0.5) * width, y: (-v.y * 0.5 + 0.5) * height };
  }

  // ---------- the rover's place on the road ----------
  function roverAt(u, facing = 1) {
    u = clamp(u, 0, 1);
    const pt = curve.getPointAt(u);
    const tan = curve.getTangentAt(u);
    // It keeps to the near half of the road (towards the camera), so it shows below the pad labels.
    const side = 0;
    rover.position.set(pt.x - tan.z * side, 0.06, pt.z + tan.x * side);
    rover.rotation.y = Math.atan2(-tan.x * facing, -tan.z * facing);
    dirty = true;
  }
  const parkU = (id) => {
    const i = pads.findIndex((p) => p.id === id);
    if (i < 0) return null;
    return padU[i] - (PAD_R + 3.2) / total; // just short of the pad, facing it
  };

  // Prepare every shader before the first frame (in parallel where the browser can), so drawing it is quick.
  await pause();
  placeCamera();
  await renderer.compileAsync?.(scene, camera).catch(() => {});
  for (const t of textures) renderer.initTexture(t); // upload textures now, not on the first frame
  // The occlusion pass has its own shaders (and a normals version of every object): prepare those too.
  if (composer && renderer.compileAsync) {
    const warm = new THREE.Scene();
    const quad = new THREE.PlaneGeometry(2, 2);
    for (const pass of composer.passes) for (const v of Object.values(pass)) if (v?.isMaterial) warm.add(Object.assign(new THREE.Mesh(quad, v), { frustumCulled: false }));
    await renderer.compileAsync(warm, camera).catch(() => {});
    scene.overrideMaterial = ssao.normalMaterial;
    await renderer.compileAsync(scene, camera).catch(() => {});
    scene.overrideMaterial = null;
    quad.dispose();
    // Tiny draws link every program in three short steps (scene and shadows, the normals pass,
    // then the effect), so neither they nor the first full-size frame keep the page busy for long.
    placeCamera();
    const tiny = new THREE.WebGLRenderTarget(32, 32);
    await pause();
    renderer.setRenderTarget(tiny);
    props.visible = false; // ground, road and pads first; the buildings in their own step
    renderer.render(scene, camera);
    props.visible = true;
    await pause();
    renderer.setRenderTarget(tiny);
    renderer.render(scene, camera);
    await pause();
    scene.overrideMaterial = ssao.normalMaterial;
    renderer.render(scene, camera);
    scene.overrideMaterial = null;
    renderer.setRenderTarget(null);
    tiny.dispose();
    await pause();
    composer.setSize(32, 32);
    composer.render();
    await pause();
  }

  // ---------- the loop: draws only when something changed ----------
  const ticker = frameLoop.add((dt) => {
    if (disposed) return IDLE;
    let busy = false;
    if (flight) {
      flight.t += dt;
      const k = Math.min(1, flight.t / flight.ms);
      const e = ease(k);
      cam.x = flight.from.x + (flight.to.x - flight.from.x) * e;
      cam.z = flight.from.z + (flight.to.z - flight.from.z) * e;
      if (flight.toR) cam.r = flight.fromR + (flight.toR - flight.fromR) * e;
      if (k >= 1) (flight.toR && (cam.rGoal = cam.r), (flight = null));
      busy = dirty = true;
    } else if (inertia.active) {
      const { dx, dy } = inertia.step(dt);
      cam.x += dx / INERTIA_SCALE;
      cam.z += dy / INERTIA_SCALE;
      clampTarget();
      busy = dirty = true;
    }
    if (Math.abs(cam.r - cam.rGoal) > 0.01) {
      cam.r += (cam.rGoal - cam.r) * easeFactor(dt, 120);
      busy = dirty = true;
    }
    for (const part of padParts.values()) {
      if (Math.abs(part.lift - part.liftGoal) > 0.002) {
        part.lift += (part.liftGoal - part.lift) * easeFactor(dt, 90);
        part.g.position.y = part.lift;
        busy = dirty = true;
      }
    }
    if (drive) {
      drive.t += dt;
      const k = Math.min(1, drive.t / drive.ms);
      roverAt(drive.from + (drive.to - drive.from) * ease(k), Math.sign(drive.to - drive.from) || 1);
      if (k >= 1) {
        const done = drive.done;
        drive = null;
        done();
      }
      busy = dirty = true;
    }
    if (dirty) {
      placeCamera();
      if (composer) composer.render();
      else renderer.render(scene, camera);
      dirty = false;
      onRender?.({ project, projectPoint, roverScreen });
    }
    return busy ? ACTIVE : IDLE;
  });

  // ---------- input: drag to pan, wheel or pinch to zoom, tap a pad ----------
  const el = renderer.domElement;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const groundAt = (cx, cy) => {
    const rect = el.getBoundingClientRect();
    ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const out = new THREE.Vector3();
    return ray.ray.intersectPlane(plane, out) ? out : null;
  };
  const padAt = (cx, cy) => {
    const rect = el.getBoundingClientRect();
    ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(pickables, false)[0]?.object.userData.id || null;
  };
  const pointers = new Map();
  let drag = null;
  let pinch = null;
  let hoverId = null;
  const ac = new AbortController();
  const opt = { signal: ac.signal };
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    flight = null;
    inertia.stop();
    if (pointers.size === 1) {
      const g = groundAt(e.clientX, e.clientY);
      drag = g && { start: g, sx: e.clientX, sy: e.clientY, moved: false };
    } else if (pointers.size === 2) {
      const [a, c] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - c.x, a.y - c.y), r: cam.rGoal };
      drag = null;
    }
  }, opt);
  el.addEventListener('pointermove', (e) => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size === 2) {
      const [a, c] = [...pointers.values()];
      const d = Math.hypot(a.x - c.x, a.y - c.y) || 1;
      cam.rGoal = clamp(pinch.r * (pinch.d / d), minR(), maxR());
      ticker.wake();
      return;
    }
    if (drag) {
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
      drag.moved = true;
      el.classList.add('dragging');
      // Keep the ground point that was grabbed under the pointer (the map moves with the hand).
      placeCamera();
      camera.updateMatrixWorld();
      const g = groundAt(e.clientX, e.clientY);
      if (g) {
        cam.x += drag.start.x - g.x;
        cam.z += drag.start.z - g.z;
        clampTarget();
        inertia.track(cam.x * INERTIA_SCALE, cam.z * INERTIA_SCALE, e.timeStamp);
        dirty = true;
        ticker.wake();
      }
      return;
    }
    if (e.pointerType === 'mouse') {
      const id = padAt(e.clientX, e.clientY);
      if (id !== hoverId) {
        hoverId = id;
        el.style.cursor = id ? 'pointer' : '';
        onHover?.(id);
      }
    }
  }, opt);
  const up = (e) => {
    pointers.delete(e.pointerId);
    if (pinch && pointers.size < 2) pinch = null;
    if (drag) {
      if (drag.moved) {
        if (!reduced()) inertia.release(e.timeStamp);
        ticker.wake();
      } else if (e.type === 'pointerup') {
        const id = padAt(e.clientX, e.clientY);
        if (id) onPick?.(id);
      }
    }
    drag = null;
    el.classList.remove('dragging');
  };
  el.addEventListener('pointerup', up, opt);
  el.addEventListener('pointercancel', up, opt);
  el.addEventListener('pointerleave', () => hoverId && ((hoverId = null), (el.style.cursor = ''), onHover?.(null)), opt);
  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    flight = null;
    // A trackpad's two-finger scroll pans; a mouse wheel (or pinch on a trackpad) zooms.
    if (!e.ctrlKey && Math.abs(e.deltaX) > 0 && e.deltaMode === 0 && Math.abs(e.deltaY) < 40) {
      panScreen(e.deltaX, e.deltaY);
    } else {
      cam.rGoal = clamp(cam.rGoal * Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0012)), minR(), maxR());
    }
    ticker.wake();
  }, { passive: false, signal: ac.signal });

  const ro = new ResizeObserver(resize);
  ro.observe(host);

  resize();

  return {
    layout,
    setStates(states) {
      const bright = [mats.accentMars, mats.accentLaunch, mats.accentCity];
      const dim = [mats.dimMars, mats.dimLaunch, mats.dimCity];
      for (const [id, part] of padParts) {
        const st = states[id] || 'ahead';
        part.ringMat.color.set(STATE_COLORS[st]);
        part.ringMat.emissive.set(STATE_COLORS[st]);
        part.ringMat.emissiveIntensity = st === 'ahead' ? 0 : st === 'next' ? 0.85 : 0.55;
        // The level to play next stands a little higher; levels not reached yet have quieter rims.
        part.base = st === 'next' ? 0.1 : 0;
        part.liftGoal = part.picked ? 0.2 : part.base;
        part.lip.material = st === 'ahead' || st === 'skipped' ? dim[part.chapter] : bright[part.chapter];
      }
      dirty = true;
      ticker.wake();
    },
    select(id, { fly = true, zoom = null } = {}) {
      for (const [k, part] of padParts) {
        const on = k === id;
        part.picked = on;
        part.liftGoal = on ? 0.2 : part.base;
        part.haloMat.opacity = on ? 0.7 : 0;
        part.glowMat.opacity = on ? 0.45 : 0;
        part.ringMat.emissiveIntensity = on ? 0.9 : part.ringMat.color.getHex() === new THREE.Color(STATE_COLORS.ahead).getHex() ? 0 : 0.55;
        if (on) (part.haloMat.color.copy(part.ringMat.color), part.glowMat.color.copy(part.ringMat.color));
      }
      const p = padOf.get(id);
      if (p && fly) this.flyTo(p.x, p.z, { zoom });
      dirty = true;
      ticker.wake();
    },
    flyTo(x, z0, { ms = null, zoom = null } = {}) {
      // Aim halfway between the spot and the highway (z = 0), so the city and its road share the view.
      const z = z0 * 0.5;
      inertia.stop();
      const dist = Math.hypot(x - cam.x, z - cam.z);
      if (reduced() || ms === 0) {
        cam.x = x;
        cam.z = z;
        if (zoom) cam.r = cam.rGoal = clamp(zoom * fit * LENS, minR(), maxR());
        flight = null;
      } else {
        flight = { from: { x: cam.x, z: cam.z }, to: { x, z }, t: 0, ms: ms ?? clamp(500 + dist * 18, 500, 1600), fromR: cam.r, toR: zoom ? clamp(zoom * fit * LENS, minR(), maxR()) : 0 };
      }
      dirty = true;
      ticker.wake();
    },
    park(id) {
      const u = parkU(id);
      if (u == null) return;
      roverU = u;
      roverAt(u);
      ticker.wake();
    },
    drive(fromId, toId) {
      const a = parkU(fromId);
      const z = parkU(toId);
      if (a == null || z == null || reduced()) {
        if (z != null) this.park(toId);
        return Promise.resolve();
      }
      roverU = z;
      return new Promise((done) => {
        drive = { from: a, to: z, t: 0, ms: clamp(Math.abs(z - a) * total * 140, 900, 2600), done };
        ticker.wake();
      });
    },
    setInset({ right = 0, bottom = 0 }) {
      if (right === inset.right && bottom === inset.bottom) return;
      inset.right = right;
      inset.bottom = bottom;
      resize();
    },
    project,
    projectPoint,
    panScreen(dx, dy) {
      flight = null;
      panScreen(dx, dy);
      ticker.wake();
    },
    get roverU() {
      return roverU;
    },
    dispose() {
      disposed = true;
      ac.abort();
      ro.disconnect();
      ticker.remove();
      scene.traverse((o) => {
        if (o.isMesh || o.isInstancedMesh) {
          o.geometry?.dispose();
          if (!Object.values(mats).includes(o.material)) [o.material].flat().forEach((m) => m?.dispose());
        }
      });
      for (const g of geos) g.dispose();
      for (const m of Object.values(mats)) m.dispose();
      for (const t of textures) t.dispose();
      scene.environment?.dispose();
      ssao?.dispose();
      composer?.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
      renderer.domElement.remove();
    },
  };
}
