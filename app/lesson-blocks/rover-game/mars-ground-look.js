// How the Martian ground looks: generated bump textures, the ground shape, and its surface (scanned
// textures blended by height and slope, with a filmic finish).
// Part of the rover game's 3D scene (mars-scene-3d.js).

import * as THREE from '../../../outside-libraries/three.js';
import { smoothstep } from '../../shared/landscape-noise.js';
import { TERRAIN_SEGS, TERRAIN_SIZE, terrainData } from './mars-landscape-heights.js';

// ---------------------------------------------------------------- textures

/** A seamless normal map built from a height function h(u, v) on [0, 1)². */
export function normalTexture(size, height, strength) {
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

export function glowTexture(inner = 'rgba(255,255,255,1)') {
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


export const FILMIC_SHADER = {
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
export function buildTerrain(data, mat) {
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
export function terrainMaterial(load) {
  // Three scanned (photogrammetry) surfaces, chosen per pixel:
  //   sand (media/mars-ground-pictures/sand_*), stony soil (ground_*) and, on steep slopes, layered cliff rock
  //   (cliff_*), projected from three sides so it never stretches down a cliff face.
  const t = {
    sand: load('./media/mars-ground-pictures/sand_diff.jpg', 1, true),
    sandN: load('./media/mars-ground-pictures/sand_nrm.jpg'),
    sandR: load('./media/mars-ground-pictures/sand_rgh.jpg'),
    ground: load('./media/mars-ground-pictures/ground_diff.jpg', 1, true),
    groundN: load('./media/mars-ground-pictures/ground_nrm.jpg'),
    groundR: load('./media/mars-ground-pictures/ground_rgh.jpg'),
    cliff: load('./media/mars-ground-pictures/cliff_diff.jpg', 1, true),
    cliffN: load('./media/mars-ground-pictures/cliff_nrm.jpg'),
    cliffR: load('./media/mars-ground-pictures/cliff_rgh.jpg'),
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
