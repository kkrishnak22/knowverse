// The Mars scene for Mission Control: a hazy butterscotch Martian day over a generated landscape,
// NASA's Perseverance model, rocks, a rock sample and a goal flag. Shapes are generated in code;
// surfaces use scanned CC0 textures from assets/mars/ (see CREDITS.md there). Nothing here loads
// until the player presses Play.
//
// Rendering follows docs/ENGINEERING.md: it is driven by the shared frame loop, draws at full
// rate only while something moves, drops to a low rate for ambient motion (dust, flag, crystals),
// and stops completely when off screen or when the tab is hidden.

import * as THREE from '../../../vendor/three.js';
import { frameLoop, ACTIVE, AMBIENT, IDLE } from '../../engine/loop.js';
import { easeFactor } from '../../engine/camera.js';
import { createNoise, rng, smoothstep } from './noise.js';
import { DIRS } from './missions.js';
import { TILE, makeHeight, terrainData, TERRAIN_SIZE, TERRAIN_SEGS } from './terrain.js';
import { QUALITY, QUALITY_KEY, nextQuality } from './quality.js';
import { loadRoverModel } from './model.js';

const SUN = new THREE.Vector3(-0.55, 0.42, -0.72).normalize(); // low afternoon sun: long shadows
// A Martian day: fine dust makes the whole sky butterscotch, brightest near the horizon, with a
// pale glow around the sun. Distance fades into the same colour (aerial perspective).
const COLORS = {
  horizon: new THREE.Color('#e9bf98'),
  zenith: new THREE.Color('#b9845f'),
  halo: new THREE.Color('#fff0dc'),
  ground: new THREE.Color('#8a4a2a'),
  fog: new THREE.Color('#d9a983'),
};
const noise = createNoise(7);

// ---------------------------------------------------------------- textures

/** A seamless normal map built from a height function h(u, v) on [0, 1)². */
function normalTexture(size, height, strength) {
  const hts = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) hts[y * size + x] = height(x / size, y / size);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const at = (x, y) => hts[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** A seamless greyscale texture (for albedo variation), values from f(u, v) in [0, 1]. */
function greyTexture(size, f) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = Math.round(f(x / size, y / size) * 255);
      const i = (y * size + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function glowTexture(inner = 'rgba(255,255,255,1)') {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

// ---------------------------------------------------------------- terrain


const FILMIC_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      // Photographic grade: gentle contrast, warm shadows (dust-scattered light fills them),
      // slightly lifted blacks like a real camera, and a soft vignette.
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(luma), col, 1.05);
      col = smoothstep(vec3(0.0), vec3(1.0), col) * 0.18 + col * 0.82;
      col += vec3(0.018, 0.008, 0.0) * (1.0 - luma);
      vec2 q = vUv - 0.5;
      col *= 1.0 - dot(q, q) * 0.35;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};

/** The terrain mesh, from terrainData() (computed in a background thread). */
function buildTerrain(data, mat) {
  const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, TERRAIN_SEGS, TERRAIN_SEGS);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position.array;
  for (let i = 0; i < data.heights.length; i++) pos[i * 3 + 1] = data.heights[i];
  geo.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
  geo.setAttribute('aStone', new THREE.BufferAttribute(data.stones, 1));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

/** The terrain's material: scanned sand, stony soil and cliff rock. `load(url, repeat, srgb)` makes a texture. */
function terrainMaterial(load) {
  // Three scanned (photogrammetry) surfaces, chosen per pixel:
  //   sand (assets/mars/sand_*), stony soil (ground_*) and, on steep slopes, layered cliff rock
  //   (cliff_*), projected from three sides so it never stretches down a cliff face.
  const t = {
    sand: load('./assets/mars/sand_diff.jpg', 1, true),
    sandN: load('./assets/mars/sand_nrm.jpg'),
    sandR: load('./assets/mars/sand_rgh.jpg'),
    ground: load('./assets/mars/ground_diff.jpg', 1, true),
    groundN: load('./assets/mars/ground_nrm.jpg'),
    groundR: load('./assets/mars/ground_rgh.jpg'),
    cliff: load('./assets/mars/cliff_diff.jpg', 1, true),
    cliffN: load('./assets/mars/cliff_nrm.jpg'),
    cliffR: load('./assets/mars/cliff_rgh.jpg'),
  };
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: t.sand,
    normalMap: t.sandN,
    roughnessMap: t.sandR,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughness: 0.96,
    metalness: 0,
  });
  mat.userData.textures = Object.values(t);
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      tGround: { value: t.ground }, tGroundN: { value: t.groundN }, tGroundR: { value: t.groundR },
      tCliff: { value: t.cliff }, tCliffN: { value: t.cliffN }, tCliffR: { value: t.cliffR },
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aStone;\nvarying float vStone;\nvarying vec3 vWPos;\nvarying vec3 vWNrm;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n\tvStone = aStone;\n\tvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\n\tvWNrm = normalize(mat3(modelMatrix) * objectNormal);');
    const common = /* glsl */ `
      uniform sampler2D tGround, tGroundN, tGroundR, tCliff, tCliffN, tCliffR;
      varying float vStone;
      varying vec3 vWPos;
      varying vec3 vWNrm;
      const float SAND = 1.0 / 3.0;  // world units per texture repeat (a tile is about a rover length)
      const float STONE = 1.0 / 1.7; // large enough that stones still read from the game camera
      const float CLIFF = 1.0 / 9.0;
      // Two differently rotated and scaled samples, mixed: hides the repeat of a tiling texture.
      vec4 untiled(sampler2D s, vec2 uv) {
        return mix(texture2D(s, uv), texture2D(s, vec2(uv.y, -uv.x) * 0.37 + vec2(0.41, 0.73)), 0.4);
      }
      vec3 triW() { vec3 w = pow(abs(normalize(vWNrm)), vec3(4.0)); return w / (w.x + w.y + w.z); }
      // Screen-space change of the world position, taken outside any branch: a texture read inside
      // a branch cannot work out its own mip level reliably, which shows as seams.
      vec3 tpDx, tpDy;
      vec4 triplanar(sampler2D s) {
        vec3 w = triW();
        return textureGrad(s, vWPos.zy * CLIFF, tpDx.zy * CLIFF, tpDy.zy * CLIFF) * w.x
          + textureGrad(s, vWPos.xz * CLIFF, tpDx.xz * CLIFF, tpDy.xz * CLIFF) * w.y
          + textureGrad(s, vWPos.xy * CLIFF, tpDx.xy * CLIFF, tpDy.xy * CLIFF) * w.z;
      }
      float cliffMask() { return smoothstep(0.16, 0.42, 1.0 - normalize(vWNrm).y); } // bedrock shows on slopes, as outcrops
      float stoneMask(float sandHeight) {
        // Stones show through where the sand is thin: the sand's own relief breaks up the edge.
        return smoothstep(0.35, 0.65, vStone + (sandHeight - 0.5) * 0.5);
      }
    `;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${common}`)
      .replace('vec4 sampledDiffuseColor = texture2D( map, vMapUv );', /* glsl */ `
        tpDx = dFdx(vWPos);
        tpDy = dFdy(vWPos);
        vec4 sandC = untiled(map, vWPos.xz * SAND);
        sandC.rgb *= mix(0.88, 1.1, texture2D(map, vWPos.xz * 0.02).r); // large, soft light and dark patches
        float stoneK = stoneMask(sandC.r);
        vec4 groundC = untiled(tGround, vWPos.xz * STONE);
        groundC.rgb *= vec3(1.02, 0.84, 0.7) * 1.12; // Earth laterite, shifted to Martian butterscotch
        // Cost control: the three-sided cliff lookup (3 reads per map) runs only on slopes, and
        // roughness and normals take one read per layer (the repeat only shows in colour).
        float cliffK = cliffMask();
        vec4 sampledDiffuseColor = mix(sandC, groundC, stoneK);
        if (cliffK > 0.001) {
          vec4 cliffC = triplanar(tCliff);
          cliffC.rgb *= vec3(1.0, 0.74, 0.55) * 1.3; // grey cliff stone, stained with iron dust
          sampledDiffuseColor = mix(sampledDiffuseColor, cliffC, cliffK);
        }`)
      .replace('vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );', /* glsl */ `
        vec4 texelRoughness = mix(texture2D(roughnessMap, vWPos.xz * SAND), texture2D(tGroundR, vWPos.xz * STONE), stoneMask(0.5));
        if (cliffMask() > 0.001) texelRoughness = mix(texelRoughness, triplanar(tCliffR), cliffMask());`)
      .replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', /* glsl */ `
        vec3 nSand = texture2D(normalMap, vWPos.xz * SAND).xyz * 2.0 - 1.0;
        vec3 nStone = texture2D(tGroundN, vWPos.xz * STONE).xyz * 2.0 - 1.0;
        vec3 mapN = mix(nSand, nStone * vec3(1.3, 1.3, 1.0), stoneMask(0.5));
        if (cliffMask() > 0.001) mapN = mix(mapN, (triplanar(tCliffN).xyz * 2.0 - 1.0) * vec3(1.6, 1.6, 1.0), cliffMask());
        mapN = normalize(mapN);`);
  };
  return mat;
}

// ---------------------------------------------------------------- sky

function buildSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      sunDir: { value: SUN },
      horizon: { value: COLORS.horizon },
      zenith: { value: COLORS.zenith },
      halo: { value: COLORS.halo },
      ground: { value: COLORS.ground },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 sunDir, horizon, zenith, halo, ground;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float up = clamp(d.y, 0.0, 1.0);
        vec3 sky = mix(horizon, zenith, pow(up, 0.6));
        // Dust haze piles up near the horizon: a bright, slightly milky band.
        sky = mix(sky, halo * 0.92 + horizon * 0.08, (1.0 - smoothstep(0.0, 0.16, up)) * 0.35);
        float s = max(dot(d, sunDir), 0.0);
        // Forward scattering: a broad warm glow around the sun and a small bright core.
        sky = mix(sky, halo, pow(s, 8.0) * 0.55);
        sky += vec3(0.32, 0.3, 0.28) * pow(s, 120.0) * 1.6;
        sky += vec3(1.0, 0.96, 0.9) * smoothstep(0.9993, 0.9997, s) * 5.0;
        vec3 col = d.y < 0.0 ? mix(horizon, ground, clamp(-d.y * 4.0, 0.0, 1.0)) : sky;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

// ---------------------------------------------------------------- props

/** Smooth shading for a non-indexed geometry: vertices at the same position share one normal. */
function smoothNormals(geo) {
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

function rockGeometry(seed, detail = 3) {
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

function roundedSlab(w, l, h, r) {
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
function buildRover(tex) {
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

function buildPhobos() {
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

function buildFlag() {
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

function buildSample(glowTex) {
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

// ---------------------------------------------------------------- particles

class Particles {
  constructor(capacity, blending, glowTex) {
    this.n = capacity;
    this.pos = new Float32Array(capacity * 3);
    this.col = new Float32Array(capacity * 3);
    this.size = new Float32Array(capacity);
    this.alpha = new Float32Array(capacity);
    this.vel = new Float32Array(capacity * 3);
    this.life = new Float32Array(capacity);
    this.max = new Float32Array(capacity);
    this.grow = new Float32Array(capacity);
    this.gravity = new Float32Array(capacity);
    this.next = 0;
    this.alive = 0;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    geo.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1));
    this.uniforms = { map: { value: glowTex }, scale: { value: 300 } };
    this.points = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending,
      vertexShader: /* glsl */ `
        attribute float size; attribute float alpha; attribute vec3 color;
        uniform float scale; varying float vA; varying vec3 vC;
        void main() {
          vA = alpha; vC = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * scale / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map; varying float vA; varying vec3 vC;
        void main() {
          float a = texture2D(map, gl_PointCoord).r * vA;
          if (a < 0.01) discard;
          gl_FragColor = vec4(vC, a);
          #include <colorspace_fragment>
        }`,
    }));
    this.points.frustumCulled = false;
  }

  spawn(x, y, z, { vx = 0, vy = 0, vz = 0, life = 1, size = 0.2, grow = 0, color = '#ffffff', gravity = 0 } = {}) {
    const i = this.next;
    this.next = (this.next + 1) % this.n;
    this.pos.set([x, y, z], i * 3);
    this.vel.set([vx, vy, vz], i * 3);
    const c = new THREE.Color(color);
    this.col.set([c.r, c.g, c.b], i * 3);
    this.life[i] = this.max[i] = life;
    this.size[i] = size;
    this.grow[i] = grow;
    this.gravity[i] = gravity;
    this.alpha[i] = 1;
  }

  update(dt) {
    const s = dt / 1000;
    let alive = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) {
        this.alpha[i] = 0;
        continue;
      }
      alive++;
      this.life[i] -= s;
      this.vel[i * 3 + 1] -= this.gravity[i] * s;
      this.vel[i * 3] *= 0.985;
      this.vel[i * 3 + 2] *= 0.985;
      this.pos[i * 3] += this.vel[i * 3] * s;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * s;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * s;
      this.size[i] += this.grow[i] * s;
      const t = Math.max(0, this.life[i] / this.max[i]);
      this.alpha[i] = t * t;
    }
    const geo = this.points.geometry;
    geo.attributes.position.needsUpdate = geo.attributes.size.needsUpdate = geo.attributes.alpha.needsUpdate = geo.attributes.color.needsUpdate = true;
    this.alive = alive;
    return alive;
  }
}

// ---------------------------------------------------------------- the scene

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class MarsScene {
  /**
   * @param {HTMLElement} host Element the canvas fills.
   * @param {{ onPick?: (tile: {x:number,y:number}) => void }} [opts]
   */
  constructor(host, opts = {}) {
    this.host = host;
    this.opts = opts;
    this.anims = [];
    this.visible = true;
    this.view = 'mission';
    this.follow = false; // Explain's follow shot (followRover)
    this.shake = 0;
    this.picking = false;
    this.listeners = new AbortController();
    this.uploadQueue = []; // textures waiting to go to the graphics card, one per frame (see _tick)
    this.textureLoads = []; // their downloads, so whenReady() can wait for them

    const renderer = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
    try {
      this.quality = Math.min(QUALITY.length - 1, Math.max(0, Number(localStorage.getItem(QUALITY_KEY)) || 0));
    } catch {
      this.quality = 0;
    }
    this.qualityState = { level: this.quality, best: 0, smoothWindows: 0, probing: false };
    renderer.setPixelRatio(this._pixelRatio());
    // AgX keeps bright dust and the sun's halo natural instead of clipping them to flat orange.
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false; // redrawn only when something moves (see _tick)
    this._shadowsDirty = true;
    renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoft was removed in r18x (it warned and fell back to this)
    renderer.domElement.className = 'kvx-canvas';
    host.append(renderer.domElement);

    const scene = (this.scene = new THREE.Scene());
    // Aerial perspective: Mars's dusty air fades distance into the colour of the horizon.
    scene.fog = new THREE.FogExp2(COLORS.fog, 0.0085); // thick enough that far mesas fade, as in photos from Mars
    this.camera = new THREE.PerspectiveCamera(36, 1.4, 0.05, 900);
    this.cam = { az: 0.5, pol: 1.08, r: 14, tx: 0, tz: 0 };
    this.camGoal = { ...this.cam };

    // A soft dark disc under objects that touch the ground, so they look planted (contact shadow).
    this.contactGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.contactMat = new THREE.MeshBasicMaterial({ map: glowTexture('rgba(255,255,255,1)'), color: '#000000', transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.textures = {
      glow: glowTexture(),
      foil: normalTexture(128, (u, v) => noise.tileFbm(u * 6, v * 6, 6, 4) * 1.4, 4),
      rockDiff: this._tex('./assets/mars/rock_diff.jpg', 2, true),
      rockNrm: this._tex('./assets/mars/rock_nrm.jpg', 2, false),
      rockRgh: this._tex('./assets/mars/rock_rgh.jpg', 2, false),
    };

    // Sky, Phobos, and image-based lighting rendered from the same sky so metal reflects Mars.
    const sky = buildSky();
    scene.add(sky, buildPhobos());
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.add(buildSky());
    this.envMap = pmrem.fromScene(envScene, 0.02).texture;
    pmrem.dispose();
    envScene.traverse((o) => (o.geometry?.dispose(), o.material?.dispose()));
    scene.environment = this.envMap;
    scene.environmentIntensity = 0.55; // light from the butterscotch sky itself

    const sun = (this.sun = new THREE.DirectionalLight('#ffd6a8', 4.4));
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.00025;
    sun.shadow.normalBias = 0.015;
    scene.add(sun, sun.target);
    // Cool sky fill above + warm terracotta bounce below for crisp dramatic contrast.
    const bounce = new THREE.DirectionalLight('#c86840', 0.42);
    bounce.position.set(-SUN.x * 20, 4, -SUN.z * 20);
    scene.add(bounce);
    scene.add(new THREE.HemisphereLight('#e7b38a', '#6e2e17', 0.5)); // sky fill is warm on Mars, never blue

    this.ambientDust = this._buildDust();
    this.windWisps = this._buildWisps();
    scene.add(this.ambientDust, this.windWisps);
    this.puffs = new Particles(220, THREE.NormalBlending, this.textures.glow);
    this.sparks = new Particles(260, THREE.AdditiveBlending, this.textures.glow);
    scene.add(this.puffs.points, this.sparks.points);

    this.rover = buildRover(this.textures);
    const headlight = new THREE.PointLight('#ffe5c4', 0.6, 2.4, 2);
    headlight.position.set(0, 0.42, -0.52);
    this.rover.body.add(headlight);
    scene.add(this.rover.root);
    this._loadRealRover();
    this.flag = buildFlag();
    scene.add(this.flag.group);
    this.sample = buildSample(this.textures.glow);
    scene.add(this.sample.group);

    this.worlds = new Map(); // grid size → landscape (terrain + scattered rocks)
    this.terrainMat = terrainMaterial((url, repeat, srgb) => this._tex(url, repeat, srgb));
    this.terrainJobs = new Map(); // grid size → Promise of terrainData()
    this._startTerrainWorker();
    this.missionGroup = new THREE.Group(); // rebuilt per mission: rocks and grid
    scene.add(this.missionGroup);
    this.tracks = new THREE.Group();
    scene.add(this.tracks);
    this.trackMat = new THREE.MeshStandardMaterial({ color: '#4a2416', roughness: 1, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.marker = this._buildMarker();
    scene.add(this.marker);
    this._buildPathParts();
    scene.add(this.pathGroup);

    this._bindInput();
    // Post-processing pipeline with hardware MSAA: Render -> subtle Bloom -> Crisp Grade -> AgX Output.
    const maxSamples = renderer.capabilities?.maxSamples || 0;
    const composerTarget = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: Math.min(4, maxSamples),
    });
    this.composer = new THREE.EffectComposer(renderer, composerTarget);
    this.composer.addPass(new THREE.RenderPass(scene, this.camera));
    this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(1, 1), 0.10, 0.25, 0.96);
    this.composer.addPass(this.bloom);
    this.filmic = new THREE.ShaderPass(FILMIC_SHADER);
    this.composer.addPass(this.filmic);
    this.composer.addPass(new THREE.OutputPass());
    // Resize once a size change settles: an animated layout change (the notes column) would
    // otherwise rebuild the render buffers on every frame of it. The canvas stretches meanwhile.
    this.ro = new ResizeObserver(() => {
      clearTimeout(this._resizeTimer);
      this._resizeTimer = setTimeout(() => this.resize(), 90);
    });
    this.ro.observe(host);
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.wake();
    });
    this.io.observe(host);
    this.bloom.enabled = QUALITY[this.quality].bloom;
    this.ticker = frameLoop.add((dt, now) => this._tick(dt, now));
    this.resize();
  }

  // ------------------------------------------------------------ mission setup

  setMission(m) {
    this.m = m;
    for (const o of [...this.missionGroup.children]) this._disposeObject(o);
    this.missionGroup.clear();
    // The landscape depends only on the grid size, so it is built once per size and reused.
    if (!this.worlds.has(m.n)) {
      this.heightAt = makeHeight(m.n); // cheap per point: used to stand things on the ground
      const world = new THREE.Group();
      world.userData.heightAt = this.heightAt;
      world.add(this._buildScatter(m.n), this._buildOutpost());
      this.worlds.set(m.n, world);
      this.scene.add(world);
      // The ground itself (148k vertices of noise) is built in a background thread.
      this._terrain(m.n).then((data) => {
        if (this.disposed) return;
        world.add(buildTerrain(data, this.terrainMat));
        this._shadowsDirty = true;
        this.wake();
      });
    }
    for (const [n, w] of this.worlds) w.visible = n === m.n;
    this.heightAt = this.worlds.get(m.n).userData.heightAt;
    this.missionGroup.add(this._buildGrid(m.n));
    this.missionGroup.add(this._buildRocks(m));
    this.gridMat.opacity = this.view === 'plan' ? 0.55 : 0.3;

    const span = (m.n * TILE) / 2 + 2.5;
    const sh = this.sun.shadow.camera;
    sh.left = sh.bottom = -span;
    sh.right = sh.top = span;
    sh.near = 1;
    sh.far = 60;
    sh.updateProjectionMatrix();
    this.sun.position.copy(SUN).multiplyScalar(30);
    this.sun.target.position.set(0, 0, 0);

    this.flag.group.position.copy(this.world(m.goal[0], m.goal[1]));
    this._shadowsDirty = true;
    this.reset();
    if (!this._introDone && this.view === 'mission') {
      this._introDone = true;
      const span = m.n * TILE;
      this.cam = { az: 0.22, pol: 1.34, r: span * 2.9, tx: 0, tz: 0 };
      this.setView(this.view, false);
    } else {
      this.setView(this.view, true);
    }
    this._warmUp();
    this.whenReady();
  }

  // ------------------------------------------------------------ loading without stalls

  /**
   * A texture whose image decodes off the main thread (ImageBitmap) and is uploaded to the
   * graphics card by _tick, one per frame, so a dozen 2k images never land in the same frame.
   */
  _tex(url, repeat = 1, srgb = false) {
    const t = new THREE.Texture();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = 16;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.flipY = false; // the bitmap is flipped while decoding instead
    this.textureLoads.push(new Promise((resolve) => {
      new THREE.ImageBitmapLoader()
        .setOptions({ imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
        .load(url, (bitmap) => {
          t.image = bitmap;
          this.uploadQueue.push(t);
          this.wake();
          resolve();
        }, undefined, () => {
          console.warn(`Texture could not load: ${url}`);
          resolve();
        });
    }));
    return t;
  }

  /** Resolves when every queued texture is on the graphics card. */
  _uploadsDone() {
    return new Promise((resolve) => {
      const check = () => (this.disposed || !this.uploadQueue.length ? resolve() : (this.wake(), setTimeout(check, 32)));
      check();
    });
  }

  /** The background thread that builds terrain; falls back to this thread where module workers are missing. */
  _startTerrainWorker() {
    this.terrainWaiting = new Map(); // grid size → resolve
    try {
      this.worker = new Worker(new URL('./terrainWorker.js', import.meta.url), { type: 'module' });
      this.worker.onmessage = ({ data }) => this.terrainWaiting.get(data.n)?.(data);
      this.worker.onerror = (e) => {
        console.warn('Terrain worker failed; building on the main thread.', e.message);
        this.worker = null;
        for (const [n, resolve] of this.terrainWaiting) resolve(terrainData(n));
      };
    } catch {
      this.worker = null;
    }
  }

  /** terrainData(n), computed once per grid size (in the background when possible). */
  _terrain(n) {
    if (!this.terrainJobs.has(n)) {
      this.terrainJobs.set(n, new Promise((resolve) => {
        if (!this.worker) return resolve(terrainData(n));
        this.terrainWaiting.set(n, resolve);
        this.worker.postMessage({ n });
      }));
    }
    return this.terrainJobs.get(n);
  }

  /**
   * Compile every material in the background, including those of objects that start hidden (the
   * scanner beam, the prediction ring): compileAsync skips hidden objects, which would then compile
   * on the spot the first time they appear. compile() gathers materials synchronously, so the
   * objects are only shown for the duration of that call, never drawn.
   */
  async _compileAll() {
    if (!this.renderer.compileAsync) return;
    const hidden = [];
    this.scene.traverse((o) => {
      if (!o.visible && !o.isLight) (hidden.push(o), (o.visible = true));
    });
    const done = this.renderer.compileAsync(this.scene, this.camera);
    for (const o of hidden) o.visible = false;
    await done.catch(() => {});
  }

  /**
   * Compile the post-processing shaders (bloom, grade, output) in the background as well: they are
   * not part of the scene, so without this they compile on the spot in the first frame (~0.5 s).
   */
  async _compilePasses() {
    if (!this.renderer.compileAsync || !this.composer) return;
    const mats = new Set();
    for (const pass of this.composer.passes) {
      for (const v of Object.values(pass)) [v].flat().forEach((m) => m?.isMaterial && mats.add(m));
      if (pass.material?.isMaterial) mats.add(pass.material);
    }
    const holder = new THREE.Scene();
    const quad = new THREE.PlaneGeometry(1, 1);
    for (const m of mats) holder.add(new THREE.Mesh(quad, m));
    await this.renderer.compileAsync(holder, this.camera).catch(() => {});
    quad.dispose();
  }

  /** Build the landscapes for other grid sizes ahead of time, so changing mission never waits. */
  prefetch(sizes) {
    for (const n of new Set(sizes)) this._terrain(n);
  }

  /**
   * Resolves once the first view is fully prepared: terrain built, textures on the graphics card,
   * shaders compiled. Until then the game shows its loading picture, so nothing stutters on screen.
   */
  whenReady() {
    this._ready ??= (async () => {
      await this._terrain(this.m.n);
      await Promise.all(this.textureLoads);
      await this._uploadsDone();
      await this._compileAll();
      await this._compilePasses();
      this._shadowsDirty = true;
      this.revealed = true; // start drawing
      this.wake();
    })();
    return this._ready;
  }

  /**
   * Compile every shader the game will need (wheel tracks, dust puffs, sparks) in the background,
   * so the first run does not freeze for half a second while the browser prepares them.
   */
  _warmUp() {
    if (this.warmed || !this.renderer.compileAsync) return;
    this.warmed = true;
    const extras = new THREE.Scene();
    const probe = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), this.trackMat);
    extras.add(probe);
    Promise.all([this.renderer.compileAsync(this.scene, this.camera), this.renderer.compileAsync(extras, this.camera, this.scene)])
      .catch(() => {}) // a failed warm-up only means the first run compiles as before
      .finally(() => probe.geometry.dispose());
  }

  /** World position of a tile centre, on the ground. */
  world(x, y) {
    const n = this.m.n;
    const wx = (x - (n - 1) / 2) * TILE;
    const wz = (y - (n - 1) / 2) * TILE;
    return new THREE.Vector3(wx, this.heightAt(wx, wz), wz);
  }

  reset() {
    const m = this.m;
    this.anims.length = 0;
    for (const t of [...this.tracks.children]) t.geometry.dispose();
    this.tracks.clear();
    const p = this.world(m.start[0], m.start[1]);
    this.yaw = -m.start[2] * (Math.PI / 2);
    this.rover.root.position.copy(p);
    this.rover.root.rotation.set(0, this.yaw, 0);
    this.rover.body.position.set(0, 0, 0);
    this.rover.body.rotation.set(0, 0, 0);
    this._setSampleShown(true);
    this.sample.group.scale.setScalar(1);
    this.sample.group.position.copy(this.world(m.sample[0], m.sample[1]));
    this.sample.light.intensity = 0.45;
    this.setPrediction(null);
    this._shadowsDirty = true;
    this.wake();
  }

  setView(view, instant = false) {
    this.view = view;
    this.follow = false;
    const span = this.m ? this.m.n * TILE : 6;
    this.camGoal = view === 'plan'
      ? { az: 0, pol: 0.02, r: span * 2.05, tx: 0, tz: 0 }
      : { az: 0.44, pol: 1.32, r: span * 2.15, tx: -Math.sin(0.44) * span * 0.22, tz: -Math.cos(0.44) * span * 0.22 };
    if (instant) Object.assign(this.cam, this.camGoal);
    if (this.gridMat) this.gridMat.opacity = view === 'plan' ? 0.55 : 0.3; // tiles read clearly when planning
    this.wake();
  }

  /** Where tile (x, y) appears on screen, in CSS pixels from the canvas's top-left corner. */
  tileOnScreen(x, y) {
    const p = this.world(x, y).project(this.camera);
    const el = this.renderer.domElement;
    return { x: ((p.x + 1) / 2) * el.clientWidth, y: ((1 - p.y) / 2) * el.clientHeight };
  }

  /** Zoom the camera in (factor < 1) or out (factor > 1), within sensible limits. */
  zoomBy(factor) {
    const span = this.m ? this.m.n * TILE : 6;
    this.camGoal.r = Math.min(span * 4.2, Math.max(span * 0.7, this.camGoal.r * factor));
    this.wake();
  }

  /** Put the camera back to the current view's framing. */
  recenter() {
    this.follow = false;
    this.setView(this.view);
  }

  /**
   * A cinematic shot for Explain: ease the camera in close to square (x, y), seen from `az`
   * (around) and `pol` (0 = straight down) at distance `r` (in map spans). It glides on the same
   * easing as every camera move; recenter() goes back to the normal framing.
   */
  focus(x, y, { r = 0.95, az = this.camGoal.az, pol = 1.08 } = {}) {
    const span = this.m ? this.m.n * TILE : 6;
    const p = this.world(x, y);
    this.follow = false;
    this.camGoal = { az, pol, r: span * r, tx: p.x, tz: p.z };
    this.wake();
  }

  /** Keep the camera on the rover while it drives (Explain's "follow" shot), at distance `r` spans. */
  followRover(r = 1.15) {
    const span = this.m ? this.m.n * TILE : 6;
    this.follow = true;
    this.camGoal = { ...this.camGoal, r: span * r, pol: 1.0 };
    this.wake();
  }

  /** Show or hide the "you predicted it stops here" marker. */
  setPrediction(tile) {
    this.prediction = tile;
    this.marker.visible = Boolean(tile);
    if (tile) this.marker.position.copy(this.world(tile.x, tile.y)).add(new THREE.Vector3(0, 0.04, 0));
    this.wake();
  }

  // ------------------------------------------------------------ route preview

  /** Shared pieces of the route preview: the arrow shape and the colours, made once. */
  _buildPathParts() {
    // A chevron lying on the ground, pointing along +Z (the direction of travel after rotation).
    const s = new THREE.Shape();
    [[0, 0.15], [0.21, -0.07], [0.21, -0.18], [0, 0.04], [-0.21, -0.18], [-0.21, -0.07]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    this.chevronGeo = new THREE.ShapeGeometry(s);
    this.chevronGeo.rotateX(Math.PI / 2);
    const mat = (color, offset) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: offset });
    // Like directions on a map: a coloured route line with light arrows on it.
    this.pathMat = mat('#4fc3f7', -3); // the route line and the end ring
    this.pathArrowMat = mat('#f2fcff', -4); // arrows, drawn on top of the line
    this.pathBadMat = mat('#ff6b6b', -4); // where it would fail
    this.pathGroup = new THREE.Group();
    this.pathFade = 1;
  }

  /** A flat strip of `width` that follows the ground through `points` (tile centres), with round joins. */
  _ribbon(points, width, mat) {
    const lift = 0.04;
    const pos = [];
    const idx = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dir = b.clone().sub(a).setY(0).normalize();
      const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(width / 2);
      const n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.12)); // short pieces so it hugs the hills
      const base = pos.length / 3;
      for (let k = 0; k <= n; k++) {
        const c = a.clone().lerp(b, k / n);
        for (const sgn of [1, -1]) {
          const x = c.x + side.x * sgn;
          const z = c.z + side.z * sgn;
          pos.push(x, this.heightAt(x, z) + lift, z);
        }
        if (k) idx.push(base + 2 * k - 2, base + 2 * k - 1, base + 2 * k, base + 2 * k - 1, base + 2 * k + 1, base + 2 * k);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    this.pathGroup.add(new THREE.Mesh(geo, mat));
    for (const p of points.slice(1, -1)) { // round joins at the corners
      const join = new THREE.Mesh(new THREE.CircleGeometry(width / 2, 20).rotateX(-Math.PI / 2), mat);
      join.position.set(p.x, this.heightAt(p.x, p.z) + lift, p.z);
      this.pathGroup.add(join);
    }
  }

  /**
   * Draw the route a program would take (route() in missions.js), or clear it with null:
   * a route line with arrows along every move, a ring where it stops with an arrow for its
   * heading, and a red line and cross up to the edge it cannot cross (a rock or the end of the
   * map). It fades in when it changes and is otherwise still: nothing animates while the player
   * thinks.
   */
  setPath(r) {
    for (const o of [...this.pathGroup.children]) {
      if (o.isInstancedMesh) o.dispose();
      else o.geometry.dispose(); // every piece is made per drawing except the shared arrow shape
    }
    this.pathGroup.clear();
    this.wake();
    if (!r || !this.m) return;

    const lift = 0.06;
    const ground = (x, z) => new THREE.Vector3(x, this.heightAt(x, z) + lift, z);
    const between = (a, b, t) => {
      const p = this.world(a[0], a[1]).lerp(this.world(b[0], b[1]), t);
      return ground(p.x, p.z);
    };
    const yawOf = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);

    // The route line, from the start through every tile it drives to.
    if (r.legs.length) this._ribbon([r.legs[0].from, ...r.legs.map((l) => l.to)].map(([x, y]) => this.world(x, y)), 0.17, this.pathMat);

    const arrows = []; // { p, yaw, scale }
    r.legs.forEach((leg, i) => {
      const yaw = yawOf(leg.from, leg.to);
      arrows.push({ p: between(leg.from, leg.to, 0.5), yaw });
      if (i < r.legs.length - 1) arrows.push({ p: between(leg.from, leg.to, 1), yaw }); // the last tile has the end ring
    });

    // Where it stops: a ring, with an arrow showing which way the rover will face.
    const dir = DIRS[r.end.d];
    const end = this.world(r.end.x, r.end.y);
    arrows.push({ p: ground(end.x, end.z), yaw: Math.atan2(dir[0], dir[1]), scale: 1.2 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.48, 48).rotateX(-Math.PI / 2), this.pathMat);
    ring.position.copy(ground(end.x, end.z));
    this.pathGroup.add(ring);

    // A move that fails: a red line up to the edge it cannot cross, and a cross there.
    if (r.blocked) {
      const from = this.world(...r.blocked.from);
      const edge = from.clone().lerp(this.world(...r.blocked.at), 0.5);
      this._ribbon([from, edge], 0.17, this.pathBadMat);
      const p = ground(edge.x, edge.z);
      const yaw = yawOf(r.blocked.from, r.blocked.at);
      for (const a of [Math.PI / 4, -Math.PI / 4]) {
        const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.12).rotateX(-Math.PI / 2), this.pathBadMat);
        bar.position.copy(p).add(new THREE.Vector3(0, 0.01, 0));
        bar.rotation.y = yaw + a;
        this.pathGroup.add(bar);
      }
    }

    const marks = new THREE.InstancedMesh(this.chevronGeo, this.pathArrowMat, arrows.length);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    arrows.forEach((c, i) => {
      const k = c.scale || 1;
      marks.setMatrixAt(i, m4.compose(c.p, q.setFromAxisAngle(up, c.yaw), new THREE.Vector3(k, k, k)));
    });
    this.pathGroup.add(marks);
    this.pathFade = 0; // fade in (see _tick)
  }

  setPicking(on) {
    this.picking = on;
    this.renderer.domElement.style.cursor = on ? 'crosshair' : '';
    if (!on && !this.prediction) this.marker.visible = false;
    this.wake();
  }

  // ------------------------------------------------------------ playing steps

  /**
   * Animate one simulated step ({ cmd, from, to, event, sample }). Resolves when it finishes.
   * @param {number} ms Duration of a move; turns take a little less.
   */
  play(step, ms) {
    this.wake();
    const r = this.rover;
    if (step.event === 'turn') {
      const from = this.yaw;
      this.yaw += step.cmd === 'left' ? Math.PI / 2 : -Math.PI / 2;
      const to = this.yaw;
      const dir = step.cmd === 'left' ? 1 : -1;
      return this._anim(ms * 0.8, (t, dt) => {
        r.root.rotation.y = from + (to - from) * easeInOut(t);
        // Turning on the spot: the two sides' wheels spin in opposite directions.
        for (const w of r.wheels) w.mesh.rotation.x += w.side * dir * dt * 0.006;
        r.body.rotation.z = Math.sin(t * Math.PI) * 0.02 * dir;
      });
    }
    const a = this.world(step.from.x, step.from.y);
    if (step.event === 'move') {
      const b = this.world(step.to.x, step.to.y);
      this._addTrack(a, b);
      let lastPuff = 0;
      return this._anim(ms, (t, dt) => {
        const e = easeInOut(t);
        r.root.position.lerpVectors(a, b, e);
        const speed = Math.sin(t * Math.PI);
        for (const w of r.wheels) w.mesh.rotation.x -= (dt / ms) * (TILE / 0.105) * speed * 1.55;
        r.body.position.y = Math.sin(t * Math.PI * 6) * 0.008 * speed;
        r.body.rotation.x = -speed * 0.025;
        lastPuff += dt;
        if (lastPuff > 45 && speed > 0.3) {
          lastPuff = 0;
          this._puff();
        }
        if (step.sample && t > 0.55 && !this.sample.taken && !this._collecting) this._collect();
      }).then(() => (r.body.rotation.x = 0));
    }
    // crash or drive off the map: lurch toward the obstacle, bounce back
    const dirv = new THREE.Vector3(...[[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]][step.from.d]);
    const hit = a.clone().addScaledVector(dirv, TILE * (step.event === 'crash' ? 0.36 : 0.45));
    return this._anim(170, (t) => r.root.position.lerpVectors(a, hit, easeInOut(t)))
      .then(() => {
        const contact = a.clone().addScaledVector(dirv, TILE * 0.5).add(new THREE.Vector3(0, 0.25, 0));
        this.shake = step.event === 'crash' ? 0.22 : 0.12;
        const cols = ['#ff7a3d', '#ffc94d', '#ff5470'];
        for (let i = 0; i < 46; i++) {
          this.sparks.spawn(contact.x, contact.y, contact.z, { vx: (Math.random() - 0.5) * 4 - dirv.x * 1.5, vy: Math.random() * 3.2, vz: (Math.random() - 0.5) * 4 - dirv.z * 1.5, life: 0.5 + Math.random() * 0.5, size: 0.08 + Math.random() * 0.08, color: cols[i % 3], gravity: 6 });
        }
        for (let i = 0; i < 14; i++) this._puff(contact, 1.6);
        if (step.event === 'offmap') r.body.rotation.x = 0.12;
        return this._anim(320, (t) => {
          r.root.position.lerpVectors(hit, a, easeInOut(t));
          r.body.rotation.x *= 0.85;
        });
      });
  }

  celebrate() {
    const p = this.world(this.m.goal[0], this.m.goal[1]);
    const cols = ['#3ddc97', '#ffc94d', '#5cc8ff', '#ffffff'];
    for (let i = 0; i < 160; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 1.2 + Math.random() * 2.6;
      this.sparks.spawn(p.x, p.y + 0.6, p.z, { vx: Math.cos(a) * s, vy: 2 + Math.random() * 3.5, vz: Math.sin(a) * s, life: 1 + Math.random() * 0.9, size: 0.06 + Math.random() * 0.09, color: cols[i % 4], gravity: 3.2 });
    }
    const body = this.rover.body;
    this._anim(700, (t) => (body.position.y = Math.sin(t * Math.PI) * 0.12 * (1 - t * 0.3)));
    this.wake();
  }

  // ------------------------------------------------------------ frame loop

  _tick(dt, now) {
    if (!this.visible) return IDLE;
    if (!this.revealed) {
      // Behind the loading picture: only upload textures. Drawing now would force every shader to
      // compile on the spot (a long freeze) instead of in the background (whenReady).
      const tex = this.uploadQueue.shift();
      if (tex) (tex.needsUpdate = true), this.renderer.initTexture(tex);
      return this.uploadQueue.length ? ACTIVE : IDLE;
    }
    let active = false;

    for (let i = this.anims.length - 1; i >= 0; i--) {
      const a = this.anims[i];
      a.t = Math.min(1, a.t + dt / a.ms);
      a.update(a.t, dt);
      if (a.t >= 1) {
        this.anims.splice(i, 1);
        a.resolve();
      }
    }
    if (this.anims.length) active = true;
    if (this.uploadQueue.length) {
      const tex = this.uploadQueue.shift();
      tex.needsUpdate = true;
      this.renderer.initTexture(tex);
      active = true;
    }

    // Camera: ease toward the goal; follow the rover a little while it drives.
    const goal = { ...this.camGoal };
    if (this.follow) {
      // Explain's follow shot: the camera keeps the rover centred as it drives.
      goal.tx = this.rover.root.position.x;
      goal.tz = this.rover.root.position.z;
    } else if (this.anims.length && this.view === 'mission' && this.m) {
      goal.tx += this.rover.root.position.x * 0.35;
      goal.tz += this.rover.root.position.z * 0.35;
    }
    const f = easeFactor(dt, 260);
    let moving = false;
    for (const k of ['az', 'pol', 'r', 'tx', 'tz']) {
      const d = goal[k] - this.cam[k];
      if (Math.abs(d) > 1e-4) moving = true;
      this.cam[k] += d * f;
    }
    if (moving) active = true;
    const { az, pol, r, tx, tz } = this.cam;
    this.camera.position.set(tx + r * Math.sin(pol) * Math.sin(az), r * Math.cos(pol) + 0.2, tz + r * Math.sin(pol) * Math.cos(az));
    if (this.shake > 0.002) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake *= Math.exp(-dt / 90);
      active = true;
    } else this.shake = 0;
    this.camera.lookAt(tx, 0.25, tz);

    // Ambient life: drifting dust, waving flag, glowing sample, pulsing goal ring.
    const s = now / 1000;
    this._updateDust(dt);
    const cloth = this.flag.cloth.geometry.attributes.position;
    const base = this.flag.base;
    for (let i = 0; i < cloth.count; i++) {
      const x = base[i * 3];
      cloth.setZ(i, Math.sin(x * 14 - s * 5) * 0.03 * (x / 0.36) + Math.sin(x * 23 - s * 7.3) * 0.008);
    }
    cloth.needsUpdate = true;
    this.flag.cloth.geometry.computeVertexNormals();
    const pulse = 0.5 + 0.5 * Math.sin(s * 2.4);
    this.flag.ring.material.opacity = 0.3 + 0.35 * pulse;
    this.flag.ring.scale.setScalar(1 + pulse * 0.08);
    if (!this.sample.taken && !this._collecting) {
      this.sample.group.rotation.y = s * 0.6;
      this.sample.glow.material.opacity = 0.55 + 0.25 * pulse;
    }
    this.marker.material.opacity = this.marker.visible ? 0.55 + 0.3 * pulse : 0;
    if (this.pathFade < 1) {
      this.pathFade = Math.min(1, this.pathFade + dt / 160);
      this.pathMat.opacity = 0.7 * this.pathFade;
      this.pathArrowMat.opacity = 0.95 * this.pathFade;
      this.pathBadMat.opacity = 0.9 * this.pathFade;
      active = true;
    }
    this.rover.led.emissiveIntensity = this.anims.length ? 1.2 + 1.8 * (Math.sin(s * 14) > 0 ? 1 : 0) : 2;

    const puffs = this.puffs.update(dt);
    const sparks = this.sparks.update(dt);
    if (puffs || sparks) active = true;

    if (this.filmic && active) this.filmic.uniforms.uTime.value = (now * 0.001) % 100;
    if (active && this._wasActive) this._govern(dt, now);
    this._wasActive = active;
    // Shadows are redrawn only when something casting them may have moved: every frame while
    // anything animates, about 8 times a second for the waving flag, and once after any change.
    this._shadowClock = (this._shadowClock || 0) + dt;
    if (active || this._shadowsDirty || this._shadowClock > 120) {
      this.renderer.shadowMap.needsUpdate = true;
      this._shadowsDirty = false;
      this._shadowClock = 0;
    }
    this.composer.render();
    return active ? ACTIVE : AMBIENT;
  }

  wake() {
    this.ticker?.wake();
  }

  _anim(ms, update) {
    return new Promise((resolve) => this.anims.push({ ms: Math.max(1, ms), t: 0, update, resolve }));
  }

  _pixelRatio() {
    return Math.min(window.devicePixelRatio || 1, QUALITY[this.quality].pr);
  }

  /** Measure frames while something moves; every 45 of them, maybe change the quality level. */
  _govern(dt, now) {
    if (document.hidden) return;
    const g = (this._gov ||= { n: 0, sum: 0, last: now });
    // A gap of 150 ms or more is the browser holding the page back (a covered or background
    // window) or a one-off hitch, not this machine's normal speed: start the window again.
    const gap = now - g.last;
    g.last = now;
    if (gap > 150) return void Object.assign(g, { n: 0, sum: 0 });
    g.n++;
    g.sum += dt;
    if (g.n < 45) return;
    const avg = g.sum / g.n;
    g.n = g.sum = 0;
    const st = this.qualityState;
    const next = nextQuality(st, avg);
    if (next !== this.quality) this._setQuality(next);
  }

  _setQuality(level) {
    this.quality = this.qualityState.level = level;
    this.bloom.enabled = QUALITY[level].bloom;
    this._gov = null; // let the new level settle before judging it
    try {
      localStorage.setItem(QUALITY_KEY, String(level));
    } catch {
      /* storage blocked: it still adapts for this visit */
    }
    this.resize();
  }

  resize() {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(this._pixelRatio());
    this.renderer.setSize(w, h, false);
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
    this.composer?.setSize(w, h);
    this.ssao?.setSize(w, h);
    this.bloom?.setSize(w, h);
    this.camera.aspect = w / h;
    // Keep the whole grid in frame on narrow screens.
    this.camera.fov = w / h < 1.1 ? 46 : 36;
    this.camera.updateProjectionMatrix();
    const pr = this.renderer.getPixelRatio();
    // Point size in pixels for a particle 1 world unit across, 1 unit away.
    const scale = (h * pr) / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.puffs.uniforms.scale.value = this.sparks.uniforms.scale.value = scale;
    this.wake();
  }

  // ------------------------------------------------------------ builders and helpers

  _buildGrid(n) {
    const px = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = px;
    const ctx = canvas.getContext('2d');
    const cell = px / n;
    ctx.strokeStyle = 'rgba(255, 236, 214, 0.75)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cell, 0);
      ctx.lineTo(i * cell, px);
      ctx.moveTo(0, i * cell);
      ctx.lineTo(px, i * cell);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 236, 214, 0.9)';
    for (let x = 0; x <= n; x++) for (let y = 0; y <= n; y++) ctx.fillRect(x * cell - 4, y * cell - 4, 8, 8);
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    const size = n * TILE;
    const geo = new THREE.PlaneGeometry(size, size, n * 6, n * 6);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, this.heightAt(pos.getX(i), pos.getZ(i)) + 0.012);
    this.gridMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    return new THREE.Mesh(geo, this.gridMat);
  }

  _buildRocks(m) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: '#b87c5a',
      map: this.textures.rockDiff,
      normalMap: this.textures.rockNrm,
      roughnessMap: this.textures.rockRgh,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughness: 1.0,
      metalness: 0.04,
    });
    m.rocks.forEach(([x, y], i) => {
      const rock = new THREE.Mesh(rockGeometry(101 + i * 7 + m.n * 13), mat);
      const p = this.world(x, y);
      const r = rng(i + 3);
      const size = TILE * (0.36 + r() * 0.08);
      rock.scale.setScalar(size);
      rock.position.set(p.x, p.y - size * 0.1, p.z); // bedded into the ground, not resting on it
      rock.rotation.y = r() * Math.PI * 2;
      rock.castShadow = rock.receiveShadow = true;
      g.add(rock);
      const contact = new THREE.Mesh(this.contactGeo, this.contactMat);
      contact.position.set(p.x, p.y + 0.015, p.z);
      contact.scale.setScalar(size * 2.6);
      contact.userData.shared = true;
      g.add(contact);
    });
    return g;
  }

  /** Hundreds of small rocks and boulders around the play area, one draw call each. */
  _buildScatter(n) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: '#b87c5a',
      map: this.textures.rockDiff,
      normalMap: this.textures.rockNrm,
      roughnessMap: this.textures.rockRgh,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughness: 1.0,
    });
    const half = (n * TILE) / 2 + TILE * 0.8;
    const place = (geo, count, minS, maxS, minD, maxD, seed) => {
      const mesh = new THREE.InstancedMesh(geo, mat, count);
      const r = rng(seed);
      const m4 = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const e = new THREE.Euler();
      let k = 0;
      for (let tries = 0; k < count && tries < count * 8; tries++) {
        const a = r() * Math.PI * 2;
        const d = minD + Math.pow(r(), 1.6) * (maxD - minD);
        const x = Math.cos(a) * d;
        const z = Math.sin(a) * d;
        if (Math.abs(x) < half && Math.abs(z) < half) continue;
        const s = minS + Math.pow(r(), 3) * (maxS - minS);
        q.setFromEuler(e.set(r() * 0.6, r() * 6.3, r() * 0.6));
        m4.compose(new THREE.Vector3(x, this.heightAt(x, z) + s * 0.15, z), q, new THREE.Vector3(s, s, s));
        mesh.setMatrixAt(k++, m4);
      }
      mesh.count = k;
      mesh.castShadow = mesh.receiveShadow = true;
      g.add(mesh);
    };
    place(rockGeometry(5, 1), 900, 0.03, 0.18, half * 0.75, 30, 21);
    place(rockGeometry(9, 2), 60, 0.25, 0.85, 15, 48, 33);
    // Tall wind-carved Martian butte spires in the mid-distance for dramatic horizon silhouettes.
    const spireGeo = rockGeometry(42, 2);
    spireGeo.scale(1.1, 2.8, 0.9);
    place(spireGeo, 14, 1.4, 2.9, 24, 52, 64);
    g.add(this._buildPebbles(n, mat));
    return g;
  }

  /**
   * Small stones on the mission grid itself, like the gravel in photos from Mars. They are far
   * smaller than a tile's rock and keep clear of tile centres, so they never look like obstacles
   * or hide the rover's wheels.
   */
  _buildPebbles(n, mat) {
    const count = n * n * 9;
    const mesh = new THREE.InstancedMesh(rockGeometry(13, 1), mat, count);
    const r = rng(77 + n);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const half = (n * TILE) / 2;
    let k = 0;
    for (let tries = 0; k < count && tries < count * 6; tries++) {
      const x = (r() * 2 - 1) * (half + TILE * 0.6);
      const z = (r() * 2 - 1) * (half + TILE * 0.6);
      // Keep the middle of each tile clear: that is where the rover, rocks and markers sit.
      const fx = (x / TILE + n / 2) % 1;
      const fz = (z / TILE + n / 2) % 1;
      if (Math.hypot(fx - 0.5, fz - 0.5) < 0.3) continue;
      const s = 0.018 + Math.pow(r(), 2.5) * 0.05;
      q.setFromEuler(e.set(r() * 3, r() * 6.3, r() * 3));
      m4.compose(new THREE.Vector3(x, this.heightAt(x, z) + s * 0.2, z), q, new THREE.Vector3(s, s * 0.7, s));
      mesh.setMatrixAt(k++, m4);
    }
    mesh.count = k;
    mesh.receiveShadow = true;
    mesh.castShadow = false; // too small to matter, and keeps the shadow pass cheap
    return mesh;
  }

  /** Distant Mars Research Outpost (habitat dome, solar array, and comms beacon) for scale. */
  _buildOutpost() {
    const g = new THREE.Group();
    const ox = -17;
    const oz = -19;
    const oy = this.heightAt(ox, oz);
    g.position.set(ox, oy - 0.12, oz);
    g.rotation.y = 0.45;

    const hull = new THREE.MeshStandardMaterial({ color: '#d9dde4', roughness: 0.42, metalness: 0.35 });
    const frame = new THREE.MeshStandardMaterial({ color: '#2b3240', roughness: 0.5, metalness: 0.7 });
    const windowGlow = new THREE.MeshStandardMaterial({ color: '#ffd59a', emissive: '#ff9642', emissiveIntensity: 1.5, roughness: 0.2 });
    const solarMat = new THREE.MeshStandardMaterial({ color: '#172b4d', roughness: 0.18, metalness: 0.85 });

    // Geodesic habitat dome + warm viewport strip
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hull);
    dome.castShadow = dome.receiveShadow = true;
    g.add(dome);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.56, 0.22, 16), windowGlow);
    ring.position.y = 0.32;
    g.add(ring);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.62, 0.2, 16), frame);
    collar.position.y = 0.1;
    collar.castShadow = collar.receiveShadow = true;
    g.add(collar);

    // Airlock tunnel
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.65, 1.1), hull);
    lock.position.set(0, 0.32, 1.55);
    lock.castShadow = lock.receiveShadow = true;
    g.add(lock);

    // Dual solar panel wings angled toward the sun
    for (const sx of [-2.4, -3.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.6, 8), frame);
      post.position.set(sx, 0.3, -0.4);
      g.add(post);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 1.5), solarMat);
      panel.position.set(sx, 0.62, -0.4);
      panel.rotation.set(0.35, 0.2, 0);
      panel.castShadow = panel.receiveShadow = true;
      g.add(panel);
    }

    // Comms tower + red aviation beacon
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 2.8, 8), frame);
    tower.position.set(1.8, 1.4, -0.7);
    tower.castShadow = true;
    g.add(tower);
    const dish = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.22, 14, 1, true), hull);
    dish.position.set(1.8, 2.25, -0.65);
    dish.rotation.x = Math.PI * 0.65;
    g.add(dish);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshStandardMaterial({ color: '#ff5c5c', emissive: '#ff3b30', emissiveIntensity: 2.5 }));
    beacon.position.set(1.8, 2.84, -0.7);
    g.add(beacon);

    return g;
  }

  _buildDust() {
    const count = 700;
    const pos = new Float32Array(count * 3);
    const r = rng(77);
    for (let i = 0; i < count; i++) pos.set([(r() - 0.5) * 30, r() * 5, (r() - 0.5) * 30], i * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(geo, new THREE.PointsMaterial({ color: '#f0c39a', size: 0.035, transparent: true, opacity: 0.45, depthWrite: false, sizeAttenuation: true }));
  }

  _buildWisps() {
    const count = 240;
    const pos = new Float32Array(count * 3);
    const r = rng(91);
    for (let i = 0; i < count; i++) pos.set([(r() - 0.5) * 26, 0.06 + r() * 0.45, (r() - 0.5) * 26], i * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(geo, new THREE.PointsMaterial({ color: '#f5cfa8', map: this.textures.glow, size: 0.24, transparent: true, opacity: 0.07, depthWrite: false, sizeAttenuation: true }));
  }

  _updateDust(dt) {
    const p = this.ambientDust.geometry.attributes.position;
    const s = dt / 1000;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i) + 0.35 * s;
      let y = p.getY(i) + Math.sin((i * 12.9 + x) * 0.7) * 0.05 * s;
      if (x > 15) x -= 30;
      if (y < 0) y += 5;
      p.setXY(i, x, y);
    }
    p.needsUpdate = true;
    const w = this.windWisps.geometry.attributes.position;
    for (let i = 0; i < w.count; i++) {
      let x = w.getX(i) + 1.15 * s;
      if (x > 13) x -= 26;
      w.setX(i, x);
    }
    w.needsUpdate = true;
  }

  _buildMarker() {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.44, 40), new THREE.MeshBasicMaterial({ color: '#ffc94d', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    return m;
  }

  _addTrack(a, b) {
    const dir = b.clone().sub(a);
    const len = dir.length();
    const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
    for (const s of [-0.38, 0.38]) {
      const geo = new THREE.PlaneGeometry(0.09, len);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, this.trackMat);
      const mid = a.clone().add(b).multiplyScalar(0.5).addScaledVector(side, s);
      mesh.position.set(mid.x, this.heightAt(mid.x, mid.z) + 0.015, mid.z);
      mesh.rotation.y = Math.atan2(dir.x, dir.z);
      this.tracks.add(mesh);
    }
  }

  _puff(at, power = 1) {
    const r = this.rover.root;
    const back = new THREE.Vector3(0, 0, 0.38).applyAxisAngle(new THREE.Vector3(0, 1, 0), r.rotation.y);
    for (const side of [-0.3, 0.3]) {
      const off = new THREE.Vector3(side, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), r.rotation.y);
      const p = at || r.position.clone().add(back).add(off);
      this.puffs.spawn(p.x, p.y + 0.05, p.z, { vx: (Math.random() - 0.5) * 0.5 * power, vy: (0.25 + Math.random() * 0.35) * power, vz: (Math.random() - 0.5) * 0.5 * power, life: 0.9 + Math.random() * 0.6, size: 0.18, grow: 0.5, color: '#c98a62' });
    }
  }

  /**
   * Show or hide the rock sample. Only its visible parts are hidden: its light stays in the scene
   * at zero brightness, because changing how many lights the scene has makes three.js recompile
   * the shader of every lit object (a freeze of a second or more, right when the rover turns).
   */
  _setSampleShown(on) {
    this.sample.taken = !on;
    for (const c of this.sample.group.children) if (!c.isLight) c.visible = on;
    if (!on) this.sample.light.intensity = 0;
  }

  _collect() {
    this._collecting = true;
    const s = this.sample;
    const start = s.group.position.clone();
    const cols = ['#5cc8ff', '#bfeaff', '#ffffff'];
    for (let i = 0; i < 40; i++) this.sparks.spawn(start.x, start.y + 0.15, start.z, { vx: (Math.random() - 0.5) * 2.5, vy: 1 + Math.random() * 2, vz: (Math.random() - 0.5) * 2.5, life: 0.7 + Math.random() * 0.5, size: 0.07, color: cols[i % 3], gravity: 2.5 });
    const beam = this.rover.scanBeam;
    beam.visible = true;
    this._anim(520, (t) => {
      const target = this.rover.root.position.clone().add(new THREE.Vector3(0, 0.5, 0));
      s.group.position.lerpVectors(start, target, easeInOut(t));
      s.group.scale.setScalar(1 - t);
      s.light.intensity = 1.4 * (1 - t);
      beam.material.opacity = Math.sin(t * Math.PI) * 0.38;
    }).then(() => {
      this._setSampleShown(false);
      beam.visible = false;
      beam.material.opacity = 0;
      this._collecting = false;
    });
  }

  /** The map square under a point on screen (client coordinates), or null off the map. */
  tileAt(clientX, clientY) {
    if (!this.m) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) return null;
    const n = this.m.n;
    const x = Math.round(hit.x / TILE + (n - 1) / 2);
    const y = Math.round(hit.z / TILE + (n - 1) / 2);
    return x >= 0 && y >= 0 && x < n && y < n ? { x, y } : null;
  }

  _bindInput() {
    const el = this.renderer.domElement;
    const signal = this.listeners.signal;
    let drag = null;
    const tileAt = (e) => this.tileAt(e.clientX, e.clientY);
    el.addEventListener('pointerdown', (e) => {
      if (this.picking) {
        const t = tileAt(e);
        if (t) this.opts.onPick?.(t);
        return;
      }
      drag = { x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    }, { signal });
    el.addEventListener('pointermove', (e) => {
      if (this.picking) {
        const t = tileAt(e);
        this.marker.visible = Boolean(t) || Boolean(this.prediction);
        if (t) this.marker.position.copy(this.world(t.x, t.y)).add(new THREE.Vector3(0, 0.04, 0));
        this.wake();
        return;
      }
      if (!drag) return;
      // Drag to look around the landing site (mission view only).
      if (this.view === 'mission') {
        this.camGoal.az -= (e.clientX - drag.x) * 0.006;
        this.camGoal.pol = Math.min(1.36, Math.max(0.35, this.camGoal.pol - (e.clientY - drag.y) * 0.004));
        this.wake();
      }
      drag = { x: e.clientX, y: e.clientY };
    }, { signal });
    el.addEventListener('pointerup', () => (drag = null), { signal });
    el.addEventListener('pointercancel', () => (drag = null), { signal });
    el.addEventListener('dblclick', () => this.setView(this.view), { signal });
    // A trackpad pinch arrives as ctrl+wheel. Handle it here, or the browser zooms the whole page
    // and the player is left with no obvious way back. Plain scrolling zooms only when the game
    // owns the screen (opts.captureWheel), so it never hijacks scrolling the page.
    el.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && !this.opts.captureWheel?.()) return;
      e.preventDefault();
      this.zoomBy(Math.exp(e.deltaY * (e.ctrlKey ? 0.012 : 0.0016)));
    }, { signal, passive: false });
  }

  _disposeObject(obj) {
    obj.traverse((o) => {
      if (o.userData.shared) return; // shared parts (contact shadows) are released in dispose()
      o.geometry?.dispose();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const mat of mats) {
        for (const key of ['map', 'normalMap']) if (mat[key] && !Object.values(this.textures).includes(mat[key])) mat[key].dispose();
        mat.userData.textures?.forEach((t) => t.dispose());
        mat.dispose();
      }
    });
  }

  /** Load NASA's public-domain Perseverance GLB, replacing the coded fallback once ready. */
  async _loadRealRover() {
    try {
      const model = await loadRoverModel(); // js/kit/rover/model.js: scaled, grounded, small textures
      if (this.disposed) return this._disposeObject(model);
      // Swap out the fallback meshes inside rover.body while keeping scanBeam & root transform.
      const keep = new Set([this.rover.scanBeam]);
      for (const child of [...this.rover.body.children]) {
        if (!keep.has(child)) child.visible = false;
      }
      for (const w of this.rover.wheels) w.mesh.visible = false;
      // Prepare it before it appears: compile its materials, then upload its textures one per frame.
      await this.renderer.compileAsync?.(model, this.camera, this.scene).catch(() => {});
      const textures = model.userData.textures;
      if (this.disposed) return this._disposeObject(model);
      this.uploadQueue.push(...textures);
      await this._uploadsDone();
      if (this.disposed) return this._disposeObject(model);
      this.rover.body.add(model);
      this._shadowsDirty = true;
      this.wake();
    } catch (err) {
      // Keep the coded rover, but say why: a silent failure here once cost every visitor a
      // wasted 5 MB download without anyone noticing.
      console.warn('Rover model could not load; using the built-in rover.', err);
    }
  }

  dispose() {
    this.disposed = true;
    this.worker?.terminate();
    this.ticker?.remove();
    this.ticker = null;
    this.listeners.abort();
    this.ro.disconnect();
    clearTimeout(this._resizeTimer);
    this.io.disconnect();
    this.anims.length = 0;
    this._disposeObject(this.scene);
    for (const t of Object.values(this.textures)) t.dispose();
    this.contactMat.map.dispose();
    this.contactMat.dispose();
    this.contactGeo.dispose();
    this.chevronGeo.dispose();
    this.pathMat.dispose();
    this.pathArrowMat.dispose();
    this.pathBadMat.dispose();
    this.envMap.dispose();
    this.ssao?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
