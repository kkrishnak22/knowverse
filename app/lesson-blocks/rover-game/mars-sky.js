// The Martian sky: a dome that fades from a pale horizon to a butterscotch top, with a glow around the sun.
// Part of the rover game's 3D scene (mars-scene-3d.js).

import * as THREE from '../../../outside-libraries/three.js';
import { smoothstep } from '../../shared/landscape-noise.js';
import { COLORS, SUN } from './mars-sun-and-colours.js';

// ---------------------------------------------------------------- sky

export function buildSky() {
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
