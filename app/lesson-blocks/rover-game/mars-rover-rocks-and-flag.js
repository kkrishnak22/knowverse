// The things standing on Mars, made in code: rocks, the stand-in rover (until the real model loads),
// Phobos, the goal flag and the rock sample.
// Part of the rover game's 3D scene (mars-scene-3d.js).

import * as THREE from '../../../outside-libraries/three.js';
import { rng, smoothstep } from '../../shared/landscape-noise.js';
import { noise } from './mars-sun-and-colours.js';

// ---------------------------------------------------------------- props

/** Smooth shading for a non-indexed geometry: vertices at the same position share one normal. */
export function smoothNormals(geo) {
  geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const sums = new Map();
  const key = (i) => `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = key(i);
    const v = sums.get(k) || [0, 0, 0];
    v[0] += nrm.getX(i); v[1] += nrm.getY(i); v[2] += nrm.getZ(i);
    sums.set(k, v);
  }
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = sums.get(key(i));
    const l = Math.hypot(x, y, z) || 1;
    nrm.setXYZ(i, x / l, y / l, z / l);
  }
  nrm.needsUpdate = true;
}

export function rockGeometry(seed, detail = 3) {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position;
  const r = rng(seed);
  const ox = r() * 100;
  const oz = r() * 100;
  const squash = 0.55 + r() * 0.25;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const big = noise.fbm3(v.x * 1.3 + ox, v.y * 1.3, v.z * 1.3 + oz, 3);
    const small = noise.fbm3(v.x * 5 + ox, v.y * 5, v.z * 5 + oz, 2);
    v.multiplyScalar(0.72 + big * 0.55 + small * 0.12);
    v.y *= squash;
    if (v.y < -0.15) v.y = -0.15 + (v.y + 0.15) * 0.3; // flat-ish base so it sits in the sand
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  // Real rocks break along planes: shave the shape with a few random cuts for crisp facets.
  const cuts = Array.from({ length: 5 }, () => {
    const n = new THREE.Vector3(r() - 0.5, (r() - 0.2) * 0.9, r() - 0.5).normalize();
    return { n, d: 0.55 + r() * 0.3 };
  });
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    for (const { n, d } of cuts) {
      const over = v.dot(n) - d;
      if (over > 0) v.addScaledVector(n, -over);
    }
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  smoothNormals(geo);
  // Dust settles on upward-facing surfaces.
  const nrm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const dark = new THREE.Color('#3b2a24');
  const dusty = new THREE.Color('#a8673f');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    c.copy(dark).lerp(dusty, smoothstep(0.35, 0.95, nrm.getY(i)) * 0.85);
    c.multiplyScalar(0.55 + 0.45 * smoothstep(-0.15, 0.3, pos.getY(i))); // darker where it meets the ground
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

export function roundedSlab(w, l, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -l / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + l - r);
  s.quadraticCurveTo(x + w, y + l, x + w - r, y + l);
  s.lineTo(x + r, y + l);
  s.quadraticCurveTo(x, y + l, x, y + l - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 6 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -h / 2, 0);
  return geo;
}

/** A six-wheeled rover in the style of NASA's Mars rovers. Faces -Z. */
export function buildRover(tex) {
  const root = new THREE.Group();
  const body = new THREE.Group(); // bobs and tilts on the suspension
  root.add(body);
  const white = new THREE.MeshStandardMaterial({ color: '#cfc8bc', roughness: 0.62, metalness: 0.1 });
  const grey = new THREE.MeshStandardMaterial({ color: '#6b6f78', roughness: 0.44, metalness: 0.78 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1c1f26', roughness: 0.6, metalness: 0.42 });
  const gold = new THREE.MeshStandardMaterial({ color: '#c79132', roughness: 0.32, metalness: 1, normalMap: tex.foil, normalScale: new THREE.Vector2(1.1, 1.1) });
  const glass = new THREE.MeshStandardMaterial({ color: '#090d14', roughness: 0.06, metalness: 0.92 });
  const led = new THREE.MeshStandardMaterial({ color: '#ff7a3d', emissive: '#ff7a3d', emissiveIntensity: 1.6 });
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Chassis, gold-foil deck and equipment
  add(body, roundedSlab(0.56, 0.74, 0.16, 0.06), white, 0, 0.36, 0);
  add(body, new THREE.BoxGeometry(0.5, 0.025, 0.6), gold, 0, 0.455, 0.02);
  add(body, new THREE.BoxGeometry(0.2, 0.08, 0.16), white, 0.12, 0.5, 0.12);
  add(body, new THREE.BoxGeometry(0.14, 0.05, 0.12), dark, -0.13, 0.49, 0.18);
  // Power unit (RTG) angled off the back, with cooling fins
  const rtg = new THREE.Group();
  rtg.position.set(0, 0.45, 0.43);
  rtg.rotation.x = -0.75;
  body.add(rtg);
  add(rtg, new THREE.CylinderGeometry(0.065, 0.065, 0.3, 20), dark);
  for (let i = 0; i < 6; i++) {
    const fin = add(rtg, new THREE.BoxGeometry(0.2, 0.26, 0.012), grey);
    fin.rotation.y = (i / 6) * Math.PI;
  }
  // Mast with camera head
  add(body, new THREE.CylinderGeometry(0.022, 0.026, 0.5, 14), white, 0.17, 0.7, -0.24);
  const head = new THREE.Group();
  head.position.set(0.17, 0.97, -0.24);
  body.add(head);
  add(head, roundedSlab(0.2, 0.09, 0.08, 0.02), white);
  for (const sx of [-0.045, 0.045]) {
    const lens = add(head, new THREE.CylinderGeometry(0.02, 0.022, 0.03, 18), glass, sx, 0, -0.055);
    lens.rotation.x = Math.PI / 2;
  }
  add(head, new THREE.BoxGeometry(0.03, 0.02, 0.02), led, -0.085, 0.03, -0.04);
  // Mast-cam scanner cone (hidden until scanning a rock sample)
  const scanMat = new THREE.MeshBasicMaterial({ color: '#5cc8ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const scanGeo = new THREE.ConeGeometry(0.45, 1.35, 24, 1, true);
  scanGeo.translate(0, -0.675, 0);
  const scanBeam = new THREE.Mesh(scanGeo, scanMat);
  scanBeam.position.set(0.17, 0.95, -0.26);
  scanBeam.rotation.x = 0.55;
  scanBeam.visible = false;
  body.add(scanBeam);
  // High-gain antenna dish
  const dishGeo = new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.06, 0.008), new THREE.Vector2(0.11, 0.03), new THREE.Vector2(0.115, 0.04)], 28);
  const dish = add(body, dishGeo, white, -0.14, 0.56, -0.08);
  dish.rotation.set(-0.9, 0, 0.35);
  add(body, new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), grey, -0.14, 0.5, -0.08);
  // Folded robotic arm at the front
  add(body, new THREE.BoxGeometry(0.34, 0.035, 0.035), grey, -0.02, 0.36, -0.43);
  add(body, new THREE.BoxGeometry(0.09, 0.08, 0.07), dark, 0.16, 0.36, -0.45);

  // Rocker-bogie suspension and six wheels
  const wheels = [];
  // Wheels with raised grousers (tread cleats), like the rovers' machined aluminium wheels.
  const wheelGeo = new THREE.CylinderGeometry(0.112, 0.112, 0.11, 36, 1, false);
  {
    const wp = wheelGeo.attributes.position;
    for (let i = 0; i < wp.count; i++) {
      const x = wp.getX(i);
      const z = wp.getZ(i);
      const r = Math.hypot(x, z);
      if (r < 0.1) continue; // cap centres
      const seg = Math.round(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 36);
      const k = (seg % 2 === 0 ? 0.122 : 0.112) / r;
      wp.setX(i, x * k);
      wp.setZ(i, z * k);
    }
    wheelGeo.computeVertexNormals();
  }
  wheelGeo.rotateZ(Math.PI / 2);
  const treadMat = new THREE.MeshStandardMaterial({ color: '#5b5e66', roughness: 0.56, metalness: 0.78 });
  const hubMat = new THREE.MeshStandardMaterial({ color: '#8f939c', roughness: 0.42, metalness: 0.85 });
  for (const side of [-1, 1]) {
    const x = side * 0.36;
    const rocker = add(body, new THREE.BoxGeometry(0.035, 0.035, 0.62), grey, x, 0.26, -0.06);
    rocker.rotation.x = 0.12;
    add(body, new THREE.BoxGeometry(0.03, 0.03, 0.34), grey, x, 0.2, 0.22);
    for (const z of [-0.33, 0.02, 0.32]) {
      add(body, new THREE.BoxGeometry(0.025, 0.12, 0.025), grey, x, 0.17, z);
      const w = new THREE.Mesh(wheelGeo, [treadMat, hubMat, hubMat]);
      w.position.set(x + side * 0.02, 0.122, z);
      w.castShadow = true;
      root.add(w);
      wheels.push({ mesh: w, side });
    }
  }
  return { root, body, wheels, led, scanBeam };
}

export function buildPhobos() {
  const geo = new THREE.IcosahedronGeometry(1.1, 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = noise.fbm3(v.x * 1.4, v.y * 1.4, v.z * 1.4, 3);
    v.multiplyScalar(0.88 + n * 0.24);
    v.y *= 0.82;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: '#9c8c80', roughness: 0.95, metalness: 0.05 });
  const moon = new THREE.Mesh(geo, mat);
  moon.position.set(110, 32, -165);
  moon.scale.setScalar(4.8);
  return moon;
}

export function buildFlag() {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#d9e2ec', roughness: 0.28, metalness: 0.82 });
  const basePad = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.05, 16), new THREE.MeshStandardMaterial({ color: '#2b3240', roughness: 0.5, metalness: 0.7 }));
  basePad.position.y = 0.025;
  basePad.castShadow = basePad.receiveShadow = true;
  g.add(basePad);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.9, 12), metal);
  pole.position.y = 0.45;
  pole.castShadow = true;
  g.add(pole);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), new THREE.MeshStandardMaterial({ color: '#8affc8', emissive: '#3ddc97', emissiveIntensity: 2.2 }));
  tip.position.y = 0.91;
  g.add(tip);
  const clothGeo = new THREE.PlaneGeometry(0.38, 0.22, 14, 6);
  clothGeo.translate(0.19, 0, 0);
  const cloth = new THREE.Mesh(clothGeo, new THREE.MeshStandardMaterial({ color: '#3ddc97', emissive: '#16a46a', emissiveIntensity: 0.42, roughness: 0.65, side: THREE.DoubleSide }));
  cloth.position.y = 0.76;
  cloth.castShadow = true;
  g.add(cloth);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 48), new THREE.MeshBasicMaterial({ color: '#3ddc97', transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  g.add(ring);
  const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.28, 48), new THREE.MeshBasicMaterial({ color: '#8affc8', transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.028;
  g.add(innerRing);
  const beacon = new THREE.PointLight('#3ddc97', 0.55, 2.6, 2);
  beacon.position.y = 0.35;
  g.add(beacon);
  return { group: g, cloth, ring, base: Float32Array.from(clothGeo.attributes.position.array) };
}

export function buildSample(glowTex) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#7fd8ff', emissive: '#2aa7ff', emissiveIntensity: 1.6, roughness: 0.15, metalness: 0.1 });
  const r = rng(11);
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.07 + r() * 0.06, 0), mat);
    m.scale.y = 1.8 + r();
    m.position.set((r() - 0.5) * 0.2, 0.08 + r() * 0.04, (r() - 0.5) * 0.2);
    m.rotation.set((r() - 0.5) * 0.8, r() * 3, (r() - 0.5) * 0.8);
    m.castShadow = true;
    g.add(m);
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#5cc8ff', transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(0.9, 0.9, 1);
  glow.position.y = 0.15;
  g.add(glow);
  const light = new THREE.PointLight('#5cc8ff', 0.45, 2.0, 2);
  light.position.y = 0.25;
  g.add(light);
  return { group: g, glow, light };
}
